import JSZip from 'jszip';
import { sanitizeCrateName } from '../data/forgePresets';
import { ForgeProject } from '../types/forge';

export interface GeneratedRustFile {
  path: string;
  language: 'toml' | 'rust' | 'json' | 'markdown';
  summary: string;
  content: string;
}

function esc(str: string): string {
  return str.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, ' ');
}

function hexToSrgbTuple(hex: string): string {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2) || 'cc', 16) / 255;
  const g = parseInt(clean.slice(2, 4) || 'cc', 16) / 255;
  const b = parseInt(clean.slice(4, 6) || 'cc', 16) / 255;
  return `Color::srgb(${r.toFixed(3)}, ${g.toFixed(3)}, ${b.toFixed(3)})`;
}

export function generateRustForgeProject(project: ForgeProject): GeneratedRustFile[] {
  const crateName = sanitizeCrateName(project.crateName);

  const cargoToml = `[package]
name = "${crateName}"
version = "0.1.0"
edition = "2021"
description = "${esc(project.description)}"

[dependencies]
bevy = "0.14"
serde = { version = "1.0", features = ["derive"] }
serde_json = "1.0"

[profile.dev]
opt-level = 1

[profile.dev.package."*"]
opt-level = 3
`;

  const matsCode = project.materials
    .map(
      (m) => `        MaterialDef {
            id: "${esc(m.id)}".into(),
            name: "${esc(m.name)}".into(),
            base_color: ${hexToSrgbTuple(m.baseColor)},
            roughness: ${m.roughness.toFixed(2)},
            metalness: ${m.metalness.toFixed(2)},
            emissive_intensity: ${m.emissiveIntensity.toFixed(2)},
        },`
    )
    .join('\n');

  const entitiesCode = project.entities
    .map((e) => {
      const pos = `Vec3::new(${e.transform.position.map((v) => v.toFixed(2)).join(', ')})`;
      const rot = `Vec3::new(${e.transform.rotation.map((v) => v.toFixed(2)).join(', ')})`;
      const scale = `Vec3::new(${e.transform.scale.map((v) => v.toFixed(2)).join(', ')})`;
      const matId =
        e.kind === 'character' || e.kind === 'prop' ? esc(e.materialId) : '';
      const subKind =
        e.kind === 'character'
          ? e.archetype
          : e.kind === 'prop'
            ? e.propKind
            : e.kind === 'light'
              ? e.lightKind
              : e.cameraMode;
      const role = e.kind === 'character' ? e.role : '';
      const speed = e.kind === 'character' ? e.moveSpeed.toFixed(2) : '0.0';
      const intensity = e.kind === 'light' ? e.intensity.toFixed(2) : '0.0';
      const color = e.kind === 'light' ? hexToSrgbTuple(e.color) : 'Color::WHITE';
      return `        EntityDef {
            id: "${esc(e.id)}".into(),
            name: "${esc(e.name)}".into(),
            kind: "${e.kind}".into(),
            sub_kind: "${subKind}".into(),
            role: "${role}".into(),
            material_id: "${matId}".into(),
            position: ${pos},
            rotation_deg: ${rot},
            scale: ${scale},
            visible: ${e.visible},
            move_speed: ${speed},
            light_intensity: ${intensity},
            light_color: ${color},
        },`;
    })
    .join('\n');

  const logicCode = project.logicRules
    .map(
      (r) => `        LogicRuleDef {
            id: "${esc(r.id)}".into(),
            name: "${esc(r.name)}".into(),
            enabled: ${r.enabled},
            trigger: "${esc(r.trigger)}".into(),
            trigger_param: "${esc(r.triggerParam)}".into(),
            action: "${esc(r.action)}".into(),
            target_entity_id: "${esc(r.targetEntityId)}".into(),
            action_value: "${esc(r.actionValue)}".into(),
        },`
    )
    .join('\n');

  const sceneRs = `use bevy::prelude::*;

#[derive(Debug, Clone)]
pub struct MaterialDef {
    pub id: String,
    pub name: String,
    pub base_color: Color,
    pub roughness: f32,
    pub metalness: f32,
    pub emissive_intensity: f32,
}

#[derive(Debug, Clone)]
pub struct EntityDef {
    pub id: String,
    pub name: String,
    pub kind: String,
    pub sub_kind: String,
    pub role: String,
    pub material_id: String,
    pub position: Vec3,
    pub rotation_deg: Vec3,
    pub scale: Vec3,
    pub visible: bool,
    pub move_speed: f32,
    pub light_intensity: f32,
    pub light_color: Color,
}

#[derive(Debug, Clone)]
pub struct LogicRuleDef {
    pub id: String,
    pub name: String,
    pub enabled: bool,
    pub trigger: String,
    pub trigger_param: String,
    pub action: String,
    pub target_entity_id: String,
    pub action_value: String,
}

pub const PROJECT_TITLE: &str = "${esc(project.name)}";

pub fn build_materials() -> Vec<MaterialDef> {
    vec![
${matsCode}
    ]
}

pub fn build_entities() -> Vec<EntityDef> {
    vec![
${entitiesCode}
    ]
}

pub fn build_logic_rules() -> Vec<LogicRuleDef> {
    vec![
${logicCode}
    ]
}
`;

  const logicRs = `use bevy::prelude::*;
use crate::scene::{build_logic_rules, LogicRuleDef};

#[derive(Resource)]
pub struct GameLogic {
    pub rules: Vec<LogicRuleDef>,
    pub score: i32,
}

impl Default for GameLogic {
    fn default() -> Self {
        Self {
            rules: build_logic_rules(),
            score: 0,
        }
    }
}

pub fn handle_key_triggers(
    keys: Res<ButtonInput<KeyCode>>,
    logic: Res<GameLogic>,
    mut lights: Query<&mut PointLight>,
) {
    for rule in &logic.rules {
        if !rule.enabled || rule.trigger != "on_key_press" {
            continue;
        }
        let pressed = match rule.trigger_param.as_str() {
            "KeyL" => keys.just_pressed(KeyCode::KeyL),
            "KeyE" => keys.just_pressed(KeyCode::KeyE),
            "KeyF" => keys.just_pressed(KeyCode::KeyF),
            "Space" => keys.just_pressed(KeyCode::Space),
            _ => false,
        };
        if pressed && rule.action == "toggle_light" {
            for mut light in &mut lights {
                light.intensity = if light.intensity > 0.0 { 0.0 } else { 850_000.0 };
            }
        }
    }
}
`;

  const mainRs = `mod logic;
mod scene;

use bevy::prelude::*;
use logic::{handle_key_triggers, GameLogic};
use scene::{build_entities, build_materials, PROJECT_TITLE};
use std::collections::HashMap;

#[derive(Component)]
struct PlayerController {
    speed: f32,
    vel_y: f32,
}

#[derive(Component)]
struct PatrolBot {
    anchor: Vec3,
    speed: f32,
}

fn spawn_forge_scene(
    mut commands: Commands,
    mut meshes: ResMut<Assets<Mesh>>,
    mut materials: ResMut<Assets<StandardMaterial>>,
) {
    let mut mat_handles: HashMap<String, Handle<StandardMaterial>> = HashMap::new();
    for m in build_materials() {
        let handle = materials.add(StandardMaterial {
            base_color: m.base_color,
            perceptual_roughness: m.roughness,
            metallic: m.metalness,
            ..default()
        });
        mat_handles.insert(m.id, handle);
    }
    let fallback_mat = materials.add(StandardMaterial {
        base_color: Color::srgb(0.65, 0.7, 0.78),
        perceptual_roughness: 0.75,
        ..default()
    });

    // Ground plane
    commands.spawn(PbrBundle {
        mesh: meshes.add(Plane3d::default().mesh().size(120.0, 120.0)),
        material: materials.add(StandardMaterial {
            base_color: ${hexToSrgbTuple(project.groundColor)},
            perceptual_roughness: 0.92,
            ..default()
        }),
        ..default()
    });

    commands.insert_resource(AmbientLight {
        color: Color::WHITE,
        brightness: ${(project.ambientIntensity * 400).toFixed(0)}.0,
    });

    let mut spawned_camera = false;

    for e in build_entities() {
        if !e.visible {
            continue;
        }
        let transform = Transform::from_translation(e.position)
            .with_rotation(Quat::from_euler(
                EulerRot::XYZ,
                e.rotation_deg.x.to_radians(),
                e.rotation_deg.y.to_radians(),
                e.rotation_deg.z.to_radians(),
            ))
            .with_scale(e.scale);

        let mat = mat_handles
            .get(&e.material_id)
            .cloned()
            .unwrap_or_else(|| fallback_mat.clone());

        match e.kind.as_str() {
            "character" => {
                let mut entity_cmd = commands.spawn(PbrBundle {
                    mesh: meshes.add(Capsule3d::new(0.42, 1.05)),
                    material: mat,
                    transform: transform.with_translation(e.position + Vec3::Y * 0.95),
                    ..default()
                });
                if e.role == "player" {
                    entity_cmd.insert(PlayerController {
                        speed: e.move_speed,
                        vel_y: 0.0,
                    });
                } else {
                    entity_cmd.insert(PatrolBot {
                        anchor: e.position + Vec3::Y * 0.95,
                        speed: e.move_speed,
                    });
                }
            }
            "prop" => {
                let mesh = match e.sub_kind.as_str() {
                    "platform" => meshes.add(Cuboid::new(3.2, 0.36, 3.2)),
                    "wall" => meshes.add(Cuboid::new(4.2, 2.6, 0.42)),
                    "coin" => meshes.add(Sphere::new(0.42)),
                    "pillar" => meshes.add(Cylinder::new(0.38, 3.2)),
                    "tree" => meshes.add(Sphere::new(1.1)),
                    _ => meshes.add(Cuboid::new(1.2, 1.2, 1.2)),
                };
                commands.spawn(PbrBundle {
                    mesh,
                    material: mat,
                    transform,
                    ..default()
                });
            }
            "light" => {
                if e.sub_kind == "directional" {
                    commands.spawn(DirectionalLightBundle {
                        directional_light: DirectionalLight {
                            color: e.light_color,
                            illuminance: e.light_intensity * 6000.0,
                            shadows_enabled: true,
                            ..default()
                        },
                        transform: transform.looking_at(Vec3::ZERO, Vec3::Y),
                        ..default()
                    });
                } else {
                    commands.spawn(PointLightBundle {
                        point_light: PointLight {
                            color: e.light_color,
                            intensity: e.light_intensity * 55_000.0,
                            range: 20.0,
                            ..default()
                        },
                        transform,
                        ..default()
                    });
                }
            }
            "camera" if !spawned_camera => {
                spawned_camera = true;
                commands.spawn(Camera3dBundle {
                    transform: transform.looking_at(Vec3::new(0.0, 1.2, 0.0), Vec3::Y),
                    ..default()
                });
            }
            _ => {}
        }
    }

    if !spawned_camera {
        commands.spawn(Camera3dBundle {
            transform: Transform::from_xyz(10.0, 6.5, 11.5).looking_at(Vec3::ZERO, Vec3::Y),
            ..default()
        });
    }
}

fn player_movement_system(
    time: Res<Time>,
    keys: Res<ButtonInput<KeyCode>>,
    mut query: Query<(&mut Transform, &mut PlayerController)>,
) {
    let dt = time.delta_seconds();
    for (mut transform, mut player) in &mut query {
        let mut dir = Vec3::ZERO;
        if keys.pressed(KeyCode::KeyW) || keys.pressed(KeyCode::ArrowUp) {
            dir.z -= 1.0;
        }
        if keys.pressed(KeyCode::KeyS) || keys.pressed(KeyCode::ArrowDown) {
            dir.z += 1.0;
        }
        if keys.pressed(KeyCode::KeyA) || keys.pressed(KeyCode::ArrowLeft) {
            dir.x -= 1.0;
        }
        if keys.pressed(KeyCode::KeyD) || keys.pressed(KeyCode::ArrowRight) {
            dir.x += 1.0;
        }
        if dir.length_squared() > 0.0 {
            transform.translation += dir.normalize() * player.speed * dt;
        }
        if keys.just_pressed(KeyCode::Space) && transform.translation.y <= 0.98 {
            player.vel_y = 7.2;
        }
        player.vel_y -= 19.6 * dt;
        transform.translation.y = (transform.translation.y + player.vel_y * dt).max(0.95);
        if transform.translation.y <= 0.95 {
            player.vel_y = 0.0;
        }
    }
}

fn patrol_bot_system(time: Res<Time>, mut query: Query<(&mut Transform, &PatrolBot)>) {
    let t = time.elapsed_seconds();
    for (mut transform, bot) in &mut query {
        transform.translation.x = bot.anchor.x + (t * bot.speed * 0.45).cos() * 3.0;
        transform.translation.z = bot.anchor.z + (t * bot.speed * 0.45).sin() * 2.0;
    }
}

fn main() {
    App::new()
        .add_plugins(DefaultPlugins.set(WindowPlugin {
            primary_window: Some(Window {
                title: format!("{} — 3D Forge (Rust/Bevy)", PROJECT_TITLE),
                resolution: (1280., 720.).into(),
                ..default()
            }),
            ..default()
        }))
        .insert_resource(ClearColor(${hexToSrgbTuple(project.skyColor)}))
        .init_resource::<GameLogic>()
        .add_systems(Startup, spawn_forge_scene)
        .add_systems(
            Update,
            (player_movement_system, patrol_bot_system, handle_key_triggers),
        )
        .run();
}
`;

  const readmeMd = `# ${project.name}

Complete **3D Forge** game exported as a **Rust + Bevy 0.14** project.

## Scene Contents
- **${project.entities.filter((e) => e.kind === 'character').length}** Characters
- **${project.entities.filter((e) => e.kind === 'prop').length}** Objects / Props
- **${project.entities.filter((e) => e.kind === 'light').length}** Lights
- **${project.entities.filter((e) => e.kind === 'camera').length}** Cameras
- **${project.materials.length}** Shared PBR Materials
- **${project.logicRules.length}** Visual Logic Rules

## Run Locally
\`\`\`bash
cargo run --release
\`\`\`

## Controls
- **WASD / Arrow Keys**: Move Player Character
- **Space**: Jump
- **L / E / F**: Fire Visual Logic key triggers
`;

  return [
    { path: 'Cargo.toml', language: 'toml', summary: 'Bevy 0.14 & Serde dependencies', content: cargoToml },
    { path: 'src/main.rs', language: 'rust', summary: '3D scene loader, player movement, jump physics, and patrol AI', content: mainRs },
    { path: 'src/scene.rs', language: 'rust', summary: 'Generated characters, objects, lights, cameras, and materials', content: sceneRs },
    { path: 'src/logic.rs', language: 'rust', summary: 'Visual logic runtime trigger handler', content: logicRs },
    { path: 'assets/forge_project.json', language: 'json', summary: 'Full editable 3D Forge project snapshot', content: JSON.stringify(project, null, 2) },
    { path: 'README.md', language: 'markdown', summary: 'Local Rust build & control guide', content: readmeMd },
  ];
}

export async function downloadRustForgeZip(project: ForgeProject): Promise<void> {
  const zip = new JSZip();
  const folder = zip.folder(sanitizeCrateName(project.crateName));
  if (!folder) return;
  for (const file of generateRustForgeProject(project)) {
    folder.file(file.path, file.content);
  }
  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${sanitizeCrateName(project.crateName)}-bevy3d.zip`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
