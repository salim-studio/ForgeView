import JSZip from 'jszip';
import { sanitizeCrateName } from '../data/forgePresets';
import { ForgeProject } from '../types/forge';

export interface GeneratedFile {
  path: string;
  language: 'toml' | 'rust' | 'csharp' | 'cpp' | 'json' | 'markdown';
  summary: string;
  content: string;
}

function esc(str: string): string {
  return str.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\r?\n/g, ' ');
}

function toPascalCase(raw: string): string {
  const parts = raw
    .replace(/[^a-zA-Z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'ForgeGame';
  const joined = parts
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1).toLowerCase())
    .join('');
  return /^[0-9]/.test(joined) ? `Forge${joined}` : joined;
}

function hexToRgbaFloats(hex: string): [string, string, string] {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2) || 'cc', 16) / 255;
  const g = parseInt(clean.slice(2, 4) || 'cc', 16) / 255;
  const b = parseInt(clean.slice(4, 6) || 'cc', 16) / 255;
  return [r.toFixed(3), g.toFixed(3), b.toFixed(3)];
}

function hexToUnityColor(hex: string, alpha = 1): string {
  const [r, g, b] = hexToRgbaFloats(hex);
  return `new Color(${r}f, ${g}f, ${b}f, ${alpha.toFixed(2)}f)`;
}

export function generateUnityForgeProject(project: ForgeProject): GeneratedFile[] {
  const projName = toPascalCase(project.name || project.crateName);
  const skyColor = hexToUnityColor(project.skyColor);
  const groundColor = hexToUnityColor(project.groundColor);

  const manifestJson = JSON.stringify(
    {
      dependencies: {
        'com.unity.render-pipelines.universal': '17.0.3',
        'com.unity.ugui': '2.0.0',
        'com.unity.modules.physics': '1.0.0',
        'com.unity.modules.jsonserialize': '1.0.0',
      },
    },
    null,
    2
  );

  const materialsEntries = project.materials
    .map(
      (m) => `            new ForgeMaterialDef
            {
                id = "${esc(m.id)}",
                name = "${esc(m.name)}",
                baseColor = ${hexToUnityColor(m.baseColor, m.opacity)},
                emissive = ${hexToUnityColor(m.emissive)},
                emissiveIntensity = ${m.emissiveIntensity.toFixed(2)}f,
                roughness = ${m.roughness.toFixed(2)}f,
                metalness = ${m.metalness.toFixed(2)}f,
                opacity = ${m.opacity.toFixed(2)}f
            },`
    )
    .join('\n');

  const entityEntries = project.entities
    .map((e) => {
      const matId = e.kind === 'character' || e.kind === 'prop' ? esc(e.materialId) : '';
      const subKind =
        e.kind === 'character'
          ? e.archetype
          : e.kind === 'prop'
            ? e.propKind
            : e.kind === 'light'
              ? e.lightKind
              : e.cameraMode;
      const role = e.kind === 'character' ? e.role : '';
      const speed = e.kind === 'character' ? e.moveSpeed.toFixed(2) : '0.00';
      const jump = e.kind === 'character' ? e.jumpForce.toFixed(2) : '0.00';
      const patrolRadius = e.kind === 'character' ? e.patrolRadius.toFixed(2) : '0.00';
      const patrol = e.kind === 'character' ? String(e.patrol) : 'false';
      const collectible = e.kind === 'prop' ? String(e.collectible) : 'false';
      const scoreValue = e.kind === 'prop' ? String(e.scoreValue) : '0';
      const lightColor = e.kind === 'light' ? hexToUnityColor(e.color) : 'Color.white';
      const lightIntensity = e.kind === 'light' ? e.intensity.toFixed(2) : '0.00';
      const lightDistance = e.kind === 'light' ? e.distance.toFixed(2) : '20.00';
      const lightEnabled = e.kind === 'light' ? String(e.enabled) : 'true';
      const castShadow = e.kind === 'light' ? String(e.castShadow) : 'false';
      const fov = e.kind === 'camera' ? e.fov.toFixed(1) : '55.0';
      return `            new ForgeEntityDef
            {
                id = "${esc(e.id)}",
                name = "${esc(e.name)}",
                kind = "${e.kind}",
                subKind = "${subKind}",
                role = "${role}",
                materialId = "${matId}",
                position = new Vector3(${e.transform.position[0].toFixed(2)}f, ${e.transform.position[1].toFixed(2)}f, ${e.transform.position[2].toFixed(2)}f),
                rotationEuler = new Vector3(${e.transform.rotation[0].toFixed(2)}f, ${e.transform.rotation[1].toFixed(2)}f, ${e.transform.rotation[2].toFixed(2)}f),
                scale = new Vector3(${e.transform.scale[0].toFixed(2)}f, ${e.transform.scale[1].toFixed(2)}f, ${e.transform.scale[2].toFixed(2)}f),
                visible = ${e.visible},
                moveSpeed = ${speed}f,
                jumpForce = ${jump}f,
                patrol = ${patrol},
                patrolRadius = ${patrolRadius}f,
                collectible = ${collectible},
                scoreValue = ${scoreValue},
                lightColor = ${lightColor},
                lightIntensity = ${lightIntensity}f,
                lightDistance = ${lightDistance}f,
                lightEnabled = ${lightEnabled},
                castShadow = ${castShadow},
                cameraFov = ${fov}f
            },`;
    })
    .join('\n');

  const logicEntries = project.logicRules
    .map(
      (r) => `            new ForgeLogicRuleDef
            {
                id = "${esc(r.id)}",
                name = "${esc(r.name)}",
                enabled = ${r.enabled},
                trigger = "${esc(r.trigger)}",
                triggerParam = "${esc(r.triggerParam)}",
                action = "${esc(r.action)}",
                targetEntityId = "${esc(r.targetEntityId)}",
                actionValue = "${esc(r.actionValue)}"
            },`
    )
    .join('\n');

  const projectDataCs = `using System;
using UnityEngine;

namespace ForgeView.${projName}
{
    [Serializable]
    public class ForgeMaterialDef
    {
        public string id;
        public string name;
        public Color baseColor;
        public Color emissive;
        public float emissiveIntensity;
        public float roughness;
        public float metalness;
        public float opacity;
    }

    [Serializable]
    public class ForgeEntityDef
    {
        public string id;
        public string name;
        public string kind;
        public string subKind;
        public string role;
        public string materialId;
        public Vector3 position;
        public Vector3 rotationEuler;
        public Vector3 scale;
        public bool visible;
        public float moveSpeed;
        public float jumpForce;
        public bool patrol;
        public float patrolRadius;
        public bool collectible;
        public int scoreValue;
        public Color lightColor;
        public float lightIntensity;
        public float lightDistance;
        public bool lightEnabled;
        public bool castShadow;
        public float cameraFov;
    }

    [Serializable]
    public class ForgeLogicRuleDef
    {
        public string id;
        public string name;
        public bool enabled;
        public string trigger;
        public string triggerParam;
        public string action;
        public string targetEntityId;
        public string actionValue;
    }

    public static class ForgeProjectData
    {
        public const string ProjectTitle = "${esc(project.name)}";
        public const string ActiveCameraId = "${esc(project.activeCameraId)}";
        public static readonly Color SkyColor = ${skyColor};
        public static readonly Color GroundColor = ${groundColor};
        public const float FogDensity = ${project.fogDensity.toFixed(4)}f;
        public const float AmbientIntensity = ${project.ambientIntensity.toFixed(2)}f;

        public static ForgeMaterialDef[] Materials => new ForgeMaterialDef[]
        {
${materialsEntries}
        };

        public static ForgeEntityDef[] Entities => new ForgeEntityDef[]
        {
${entityEntries}
        };

        public static ForgeLogicRuleDef[] LogicRules => new ForgeLogicRuleDef[]
        {
${logicEntries}
        };
    }
}
`;

  const sceneLoaderCs = `using System.Collections.Generic;
using UnityEngine;

namespace ForgeView.${projName}
{
    public class ForgeSceneLoader : MonoBehaviour
    {
        public readonly Dictionary<string, Material> MaterialMap = new Dictionary<string, Material>();
        public readonly Dictionary<string, GameObject> EntityMap = new Dictionary<string, GameObject>();
        public readonly Dictionary<string, Camera> CameraMap = new Dictionary<string, Camera>();
        public readonly Dictionary<string, Light> LightMap = new Dictionary<string, Light>();

        [SerializeField] private bool buildOnStart = true;

        private void Start()
        {
            if (buildOnStart)
            {
                BuildScene();
            }
        }

        public void BuildScene()
        {
            MaterialMap.Clear();
            EntityMap.Clear();
            CameraMap.Clear();
            LightMap.Clear();

            RenderSettings.ambientLight = Color.white * ForgeProjectData.AmbientIntensity;
            RenderSettings.fog = ForgeProjectData.FogDensity > 0f;
            RenderSettings.fogColor = ForgeProjectData.SkyColor;
            RenderSettings.fogDensity = ForgeProjectData.FogDensity;

            var shader = Shader.Find("Universal Render Pipeline/Lit") ?? Shader.Find("Standard");
            foreach (var def in ForgeProjectData.Materials)
            {
                var mat = new Material(shader) { name = def.name };
                mat.color = def.baseColor;
                mat.SetFloat("_Smoothness", Mathf.Clamp01(1f - def.roughness));
                mat.SetFloat("_Metallic", Mathf.Clamp01(def.metalness));
                if (def.emissiveIntensity > 0.01f)
                {
                    mat.EnableKeyword("_EMISSION");
                    mat.SetColor("_EmissionColor", def.emissive * def.emissiveIntensity);
                }
                MaterialMap[def.id] = mat;
            }

            var ground = GameObject.CreatePrimitive(PrimitiveType.Plane);
            ground.name = "ForgeGround";
            ground.transform.localScale = new Vector3(12f, 1f, 12f);
            var groundMat = new Material(shader) { color = ForgeProjectData.GroundColor };
            groundMat.SetFloat("_Smoothness", 0.12f);
            ground.GetComponent<Renderer>().sharedMaterial = groundMat;

            var logicRunner = gameObject.GetComponent<ForgeLogicRunner>() ?? gameObject.AddComponent<ForgeLogicRunner>();
            logicRunner.Initialize(this);

            Camera activeCam = null;
            foreach (var def in ForgeProjectData.Entities)
            {
                GameObject go = SpawnEntity(def, shader, logicRunner);
                if (go == null) continue;
                go.SetActive(def.visible);
                EntityMap[def.id] = go;
                if (def.kind == "camera" && def.id == ForgeProjectData.ActiveCameraId)
                {
                    activeCam = go.GetComponent<Camera>();
                }
            }

            if (activeCam != null)
            {
                foreach (var kv in CameraMap)
                {
                    kv.Value.enabled = kv.Value == activeCam;
                }
            }
            else if (Camera.main == null)
            {
                var fallback = new GameObject("ForgeFallbackCamera");
                fallback.transform.position = new Vector3(10f, 6.5f, 11.5f);
                fallback.transform.LookAt(new Vector3(0f, 1.2f, 0f));
                var cam = fallback.AddComponent<Camera>();
                cam.backgroundColor = ForgeProjectData.SkyColor;
                cam.clearFlags = CameraClearFlags.SolidColor;
            }
        }

        private GameObject SpawnEntity(ForgeEntityDef def, Shader shader, ForgeLogicRunner logicRunner)
        {
            GameObject go;
            switch (def.kind)
            {
                case "character":
                {
                    go = GameObject.CreatePrimitive(PrimitiveType.Capsule);
                    go.name = def.name;
                    go.transform.position = def.position + Vector3.up * 0.95f;
                    go.transform.rotation = Quaternion.Euler(def.rotationEuler);
                    go.transform.localScale = def.scale;
                    ApplyMaterial(go, def.materialId);

                    if (def.role == "player")
                    {
                        var col = go.GetComponent<Collider>();
                        if (col != null) Destroy(col);
                        var cc = go.AddComponent<CharacterController>();
                        cc.height = 1.9f;
                        cc.radius = 0.42f;
                        var ctrl = go.AddComponent<ForgePlayerController>();
                        ctrl.moveSpeed = def.moveSpeed;
                        ctrl.jumpForce = def.jumpForce;
                    }
                    else if (def.patrol)
                    {
                        var bot = go.AddComponent<ForgePatrolBot>();
                        bot.speed = def.moveSpeed;
                        bot.radius = def.patrolRadius;
                    }
                    return go;
                }
                case "prop":
                {
                    PrimitiveType pt = PrimitiveType.Cube;
                    Vector3 baseScale = Vector3.one;
                    if (def.subKind == "coin") { pt = PrimitiveType.Sphere; baseScale = Vector3.one * 0.72f; }
                    else if (def.subKind == "pillar") { pt = PrimitiveType.Cylinder; baseScale = new Vector3(0.75f, 1.6f, 0.75f); }
                    else if (def.subKind == "platform") { baseScale = new Vector3(3.2f, 0.36f, 3.2f); }
                    else if (def.subKind == "wall") { baseScale = new Vector3(4.2f, 2.6f, 0.42f); }
                    else if (def.subKind == "tree") { pt = PrimitiveType.Sphere; baseScale = new Vector3(1.8f, 2.2f, 1.8f); }
                    else if (def.subKind == "rock") { pt = PrimitiveType.Sphere; baseScale = new Vector3(1.6f, 1.1f, 1.4f); }
                    else if (def.subKind == "pavilion") { baseScale = new Vector3(4.4f, 2.8f, 4.4f); }
                    else if (def.subKind == "vehicle") { baseScale = new Vector3(2.0f, 1.0f, 4.2f); }

                    go = GameObject.CreatePrimitive(pt);
                    go.name = def.name;
                    go.transform.position = def.position;
                    go.transform.rotation = Quaternion.Euler(def.rotationEuler);
                    go.transform.localScale = Vector3.Scale(baseScale, def.scale);
                    ApplyMaterial(go, def.materialId);

                    if (def.collectible)
                    {
                        var col = go.GetComponent<Collider>();
                        if (col != null) col.isTrigger = true;
                        var pickup = go.AddComponent<ForgeCollectible>();
                        pickup.entityId = def.id;
                        pickup.scoreValue = def.scoreValue;
                        pickup.logicRunner = logicRunner;
                    }
                    return go;
                }
                case "light":
                {
                    go = new GameObject(def.name);
                    go.transform.position = def.position;
                    go.transform.rotation = Quaternion.Euler(def.rotationEuler);
                    var light = go.AddComponent<Light>();
                    light.type = def.subKind == "directional" ? LightType.Directional
                               : def.subKind == "spot" ? LightType.Spot
                               : LightType.Point;
                    light.color = def.lightColor;
                    light.intensity = def.lightIntensity;
                    light.range = def.lightDistance;
                    light.enabled = def.lightEnabled;
                    light.shadows = def.castShadow ? LightShadows.Soft : LightShadows.None;
                    if (def.subKind == "directional")
                    {
                        go.transform.LookAt(Vector3.zero);
                    }
                    LightMap[def.id] = light;
                    return go;
                }
                case "camera":
                {
                    go = new GameObject(def.name);
                    go.transform.position = def.position;
                    go.transform.LookAt(new Vector3(0f, 1.2f, 0f));
                    var cam = go.AddComponent<Camera>();
                    cam.fieldOfView = def.cameraFov;
                    cam.backgroundColor = ForgeProjectData.SkyColor;
                    cam.clearFlags = CameraClearFlags.SolidColor;
                    cam.tag = def.id == ForgeProjectData.ActiveCameraId ? "MainCamera" : "Untagged";
                    CameraMap[def.id] = cam;
                    return go;
                }
                default:
                    return null;
            }
        }

        private void ApplyMaterial(GameObject go, string matId)
        {
            var r = go.GetComponent<Renderer>();
            if (r == null) return;
            if (!string.IsNullOrEmpty(matId) && MaterialMap.TryGetValue(matId, out var mat))
            {
                r.sharedMaterial = mat;
            }
        }
    }
}
`;

  const playerControllerCs = `using UnityEngine;

namespace ForgeView.${projName}
{
    [RequireComponent(typeof(CharacterController))]
    public class ForgePlayerController : MonoBehaviour
    {
        public float moveSpeed = 6f;
        public float jumpForce = 7.5f;
        public float gravity = -19.6f;

        private CharacterController _controller;
        private float _verticalVelocity;

        private void Awake()
        {
            _controller = GetComponent<CharacterController>();
        }

        private void Update()
        {
            float h = Input.GetAxisRaw("Horizontal");
            float v = Input.GetAxisRaw("Vertical");
            float sprint = Input.GetKey(KeyCode.LeftShift) ? 1.55f : 1f;

            Vector3 dir = new Vector3(h, 0f, v).normalized;
            if (dir.sqrMagnitude > 0.01f)
            {
                transform.forward = Vector3.Slerp(transform.forward, dir, Time.deltaTime * 12f);
            }

            if (_controller.isGrounded && _verticalVelocity < 0f)
            {
                _verticalVelocity = -2f;
            }
            if (_controller.isGrounded && Input.GetKeyDown(KeyCode.Space))
            {
                _verticalVelocity = jumpForce;
            }

            _verticalVelocity += gravity * Time.deltaTime;
            Vector3 velocity = dir * (moveSpeed * sprint) + Vector3.up * _verticalVelocity;
            _controller.Move(velocity * Time.deltaTime);
        }
    }

    public class ForgePatrolBot : MonoBehaviour
    {
        public float speed = 3f;
        public float radius = 3f;
        private Vector3 _anchor;

        private void Start() => _anchor = transform.position;

        private void Update()
        {
            float t = Time.time * speed * 0.45f;
            transform.position = new Vector3(
                _anchor.x + Mathf.Cos(t) * radius,
                _anchor.y,
                _anchor.z + Mathf.Sin(t) * radius * 0.65f
            );
        }
    }

    public class ForgeCollectible : MonoBehaviour
    {
        public string entityId;
        public int scoreValue = 100;
        public ForgeLogicRunner logicRunner;

        private void Update()
        {
            transform.Rotate(0f, 90f * Time.deltaTime, 0f, Space.World);
        }

        private void OnTriggerEnter(Collider other)
        {
            if (other.GetComponent<ForgePlayerController>() == null) return;
            logicRunner?.NotifyCollect(entityId, scoreValue);
            gameObject.SetActive(false);
        }
    }
}
`;

  const logicRunnerCs = `using UnityEngine;

namespace ForgeView.${projName}
{
    public class ForgeLogicRunner : MonoBehaviour
    {
        public int Score { get; private set; }
        public string LastMessage { get; private set; } = string.Empty;

        private ForgeSceneLoader _loader;

        public void Initialize(ForgeSceneLoader loader)
        {
            _loader = loader;
            RunTrigger("on_play_start", "start");
        }

        private void Update()
        {
            if (Input.GetKeyDown(KeyCode.L)) RunTrigger("on_key_press", "KeyL");
            if (Input.GetKeyDown(KeyCode.E)) RunTrigger("on_key_press", "KeyE");
            if (Input.GetKeyDown(KeyCode.F)) RunTrigger("on_key_press", "KeyF");
            if (Input.GetKeyDown(KeyCode.Space)) RunTrigger("on_key_press", "Space");
        }

        public void NotifyCollect(string entityId, int value)
        {
            Score += value;
            LastMessage = $"Collected (+{value}) · Score: {Score}";
            Debug.Log($"[ForgeView] {LastMessage}");
            RunTrigger("on_collect", entityId);
        }

        public void RunTrigger(string trigger, string param)
        {
            if (_loader == null) return;
            foreach (var rule in ForgeProjectData.LogicRules)
            {
                if (!rule.enabled || rule.trigger != trigger) continue;
                if (trigger != "on_play_start" && !string.IsNullOrEmpty(rule.triggerParam) && rule.triggerParam != param)
                {
                    continue;
                }
                ExecuteRule(rule);
            }
        }

        private void ExecuteRule(ForgeLogicRuleDef rule)
        {
            switch (rule.action)
            {
                case "toggle_light":
                    if (_loader.LightMap.TryGetValue(rule.targetEntityId, out var light))
                        light.enabled = !light.enabled;
                    break;
                case "set_material":
                    if (_loader.EntityMap.TryGetValue(rule.targetEntityId, out var go) &&
                        _loader.MaterialMap.TryGetValue(rule.actionValue, out var mat))
                    {
                        var r = go.GetComponent<Renderer>();
                        if (r != null) r.sharedMaterial = mat;
                    }
                    break;
                case "switch_camera":
                    foreach (var kv in _loader.CameraMap)
                        kv.Value.enabled = kv.Key == rule.targetEntityId;
                    break;
                case "toggle_visibility":
                    if (_loader.EntityMap.TryGetValue(rule.targetEntityId, out var visGo))
                        visGo.SetActive(!visGo.activeSelf);
                    break;
                case "destroy_entity":
                    if (_loader.EntityMap.TryGetValue(rule.targetEntityId, out var dstGo))
                        dstGo.SetActive(false);
                    break;
                case "move_entity_up":
                    if (_loader.EntityMap.TryGetValue(rule.targetEntityId, out var mvGo))
                        mvGo.transform.position += Vector3.up * 1.5f;
                    break;
                case "add_score":
                    if (int.TryParse(rule.actionValue, out var delta))
                        Score += delta;
                    break;
                case "show_message":
                    LastMessage = rule.actionValue;
                    Debug.Log($"[ForgeView] {rule.actionValue}");
                    break;
            }
        }
    }
}
`;

  const editorMenuCs = `#if UNITY_EDITOR
using UnityEditor;
using UnityEngine;

namespace ForgeView.${projName}.Editor
{
    public static class ForgeSceneMenu
    {
        [MenuItem("ForgeView/Build Scene Now")]
        public static void BuildInEditor()
        {
            var host = GameObject.Find("ForgeBootstrap") ?? new GameObject("ForgeBootstrap");
            var loader = host.GetComponent<ForgeSceneLoader>() ?? host.AddComponent<ForgeSceneLoader>();
            loader.BuildScene();
            Selection.activeGameObject = host;
            Debug.Log("[ForgeView] Built ${esc(project.name)} in active Unity scene.");
        }
    }
}
#endif
`;

  const readmeMd = `# ${project.name} — Unity 6 (C#) Project

Complete **3D Forge** game exported for **Unity 6 (URP)** with synced characters, objects, lights, cameras, PBR materials, and visual logic rules.

## Scene Contents
- **${project.entities.filter((e) => e.kind === 'character').length}** Characters
- **${project.entities.filter((e) => e.kind === 'prop').length}** Objects / Props
- **${project.entities.filter((e) => e.kind === 'light').length}** Lights
- **${project.entities.filter((e) => e.kind === 'camera').length}** Cameras
- **${project.materials.length}** Shared PBR Materials
- **${project.logicRules.length}** Visual Logic Rules

## Quick Start in Unity Hub
1. Open **Unity Hub** -> **Add** -> **Add project from disk** and select this extracted folder (or copy the \`Assets/\` folder into an existing URP project).
2. Open the project in **Unity 6** (or Unity 2022.3+ URP).
3. From the top menu bar click **ForgeView -> Build Scene Now** (or create an empty GameObject with \`ForgeSceneLoader\` attached and press **Play**).

## Controls
- **WASD / Arrow Keys**: Move Player Character
- **Shift**: Sprint
- **Space**: Jump
- **L / E / F**: Trigger Visual Logic key rules
`;

  return [
    { path: 'Assets/Scripts/ForgeSceneLoader.cs', language: 'csharp', summary: 'Builds characters, props, lights, cameras, and URP materials', content: sceneLoaderCs },
    { path: 'Assets/Scripts/ForgeProjectData.cs', language: 'csharp', summary: 'Generated typed snapshot of your scene and materials', content: projectDataCs },
    { path: 'Assets/Scripts/ForgePlayerController.cs', language: 'csharp', summary: 'Player WASD/Jump controller, patrol bots, and coin pickups', content: playerControllerCs },
    { path: 'Assets/Scripts/ForgeLogicRunner.cs', language: 'csharp', summary: 'Visual logic rule evaluator (keys, pickups, cameras, lights)', content: logicRunnerCs },
    { path: 'Assets/Editor/ForgeSceneMenu.cs', language: 'csharp', summary: 'One-click Unity Editor menu to bake the scene', content: editorMenuCs },
    { path: 'Packages/manifest.json', language: 'json', summary: 'Unity 6 URP and physics package dependencies', content: manifestJson },
    { path: 'Assets/Resources/forge_project.json', language: 'json', summary: 'Full editable 3D Forge project snapshot', content: JSON.stringify(project, null, 2) },
    { path: 'README.md', language: 'markdown', summary: 'Unity Hub import & Play instructions', content: readmeMd },
  ];
}

export async function downloadUnityForgeZip(project: ForgeProject): Promise<void> {
  const zip = new JSZip();
  const folderName = `${sanitizeCrateName(project.crateName)}-unity`;
  const folder = zip.folder(folderName);
  if (!folder) return;
  for (const file of generateUnityForgeProject(project)) {
    folder.file(file.path, file.content);
  }
  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${folderName}.zip`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
