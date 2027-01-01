import { ForgeProject } from '../types/forge';

export interface ParsedUrdfLink {
  name: string;
  geometryType: string;
  sizeLabel: string;
}

export interface ParsedUrdfJoint {
  name: string;
  type: 'revolute' | 'prismatic' | 'continuous' | 'fixed' | string;
  parent: string;
  child: string;
  axis: string;
  lower?: string;
  upper?: string;
}

export interface ParsedUrdfRobot {
  name: string;
  sourceFormat: 'URDF' | 'USD';
  links: ParsedUrdfLink[];
  joints: ParsedUrdfJoint[];
  rawXml: string;
}

export const SAMPLE_URDF_AGV = `<?xml version="1.0"?>
<robot name="forge_warehouse_agv">
  <link name="base_footprint"/>
  <link name="chassis_link">
    <visual>
      <geometry>
        <box size="1.45 0.92 0.34"/>
      </geometry>
    </visual>
  </link>
  <link name="lidar_turret_link">
    <visual>
      <geometry>
        <cylinder radius="0.14" length="0.18"/>
      </geometry>
    </visual>
  </link>
  <link name="wheel_left_link">
    <visual>
      <geometry>
        <cylinder radius="0.18" length="0.10"/>
      </geometry>
    </visual>
  </link>
  <link name="wheel_right_link">
    <visual>
      <geometry>
        <cylinder radius="0.18" length="0.10"/>
      </geometry>
    </visual>
  </link>
  <joint name="base_to_chassis" type="fixed">
    <parent link="base_footprint"/>
    <child link="chassis_link"/>
    <origin xyz="0 0 0.22" rpy="0 0 0"/>
  </joint>
  <joint name="lidar_scan_joint" type="continuous">
    <parent link="chassis_link"/>
    <child link="lidar_turret_link"/>
    <axis xyz="0 0 1"/>
  </joint>
  <joint name="wheel_left_joint" type="continuous">
    <parent link="chassis_link"/>
    <child link="wheel_left_link"/>
    <axis xyz="0 1 0"/>
  </joint>
  <joint name="wheel_right_joint" type="continuous">
    <parent link="chassis_link"/>
    <child link="wheel_right_link"/>
    <axis xyz="0 1 0"/>
  </joint>
</robot>`;

export const SAMPLE_URDF_ARM = `<?xml version="1.0"?>
<robot name="forge_6axis_arm">
  <link name="base_pedestal">
    <visual><geometry><cylinder radius="0.42" length="0.72"/></geometry></visual>
  </link>
  <link name="shoulder_link">
    <visual><geometry><cylinder radius="0.24" length="0.38"/></geometry></visual>
  </link>
  <link name="lower_arm_link">
    <visual><geometry><box size="0.22 0.20 1.45"/></geometry></visual>
  </link>
  <link name="upper_arm_link">
    <visual><geometry><box size="0.16 0.16 1.18"/></geometry></visual>
  </link>
  <link name="wrist_link">
    <visual><geometry><cylinder radius="0.11" length="0.22"/></geometry></visual>
  </link>
  <link name="gripper_jaw_left">
    <visual><geometry><box size="0.06 0.08 0.28"/></geometry></visual>
  </link>
  <link name="gripper_jaw_right">
    <visual><geometry><box size="0.06 0.08 0.28"/></geometry></visual>
  </link>
  <joint name="j1_waist" type="revolute">
    <parent link="base_pedestal"/>
    <child link="shoulder_link"/>
    <axis xyz="0 0 1"/>
    <limit lower="-2.6" upper="2.6" effort="120" velocity="2.1"/>
  </joint>
  <joint name="j2_shoulder" type="revolute">
    <parent link="shoulder_link"/>
    <child link="lower_arm_link"/>
    <axis xyz="0 1 0"/>
    <limit lower="-1.1" upper="1.1" effort="110" velocity="1.8"/>
  </joint>
  <joint name="j3_elbow" type="revolute">
    <parent link="lower_arm_link"/>
    <child link="upper_arm_link"/>
    <axis xyz="0 1 0"/>
    <limit lower="-1.6" upper="1.6" effort="85" velocity="2.2"/>
  </joint>
  <joint name="j4_wrist" type="revolute">
    <parent link="upper_arm_link"/>
    <child link="wrist_link"/>
    <axis xyz="0 1 0"/>
    <limit lower="-1.5" upper="1.5" effort="40" velocity="3.0"/>
  </joint>
  <joint name="grip_left_prismatic" type="prismatic">
    <parent link="wrist_link"/>
    <child link="gripper_jaw_left"/>
    <axis xyz="1 0 0"/>
    <limit lower="0.0" upper="0.12" effort="35" velocity="0.6"/>
  </joint>
  <joint name="grip_right_prismatic" type="prismatic">
    <parent link="wrist_link"/>
    <child link="gripper_jaw_right"/>
    <axis xyz="-1 0 0"/>
    <limit lower="0.0" upper="0.12" effort="35" velocity="0.6"/>
  </joint>
</robot>`;

export const SAMPLE_URDF_GRIPPER = `<?xml version="1.0"?>
<robot name="forge_pneumatic_gripper">
  <link name="flange_mount">
    <visual><geometry><cylinder radius="0.12" length="0.08"/></geometry></visual>
  </link>
  <link name="actuator_housing">
    <visual><geometry><box size="0.28 0.16 0.18"/></geometry></visual>
  </link>
  <link name="finger_left">
    <visual><geometry><box size="0.04 0.06 0.24"/></geometry></visual>
  </link>
  <link name="finger_right">
    <visual><geometry><box size="0.04 0.06 0.24"/></geometry></visual>
  </link>
  <joint name="mount_joint" type="fixed">
    <parent link="flange_mount"/>
    <child link="actuator_housing"/>
  </joint>
  <joint name="left_jaw_slide" type="prismatic">
    <parent link="actuator_housing"/>
    <child link="finger_left"/>
    <axis xyz="-1 0 0"/>
    <limit lower="0.02" upper="0.14" effort="45" velocity="0.8"/>
  </joint>
  <joint name="right_jaw_slide" type="prismatic">
    <parent link="actuator_housing"/>
    <child link="finger_right"/>
    <axis xyz="1 0 0"/>
    <limit lower="0.02" upper="0.14" effort="45" velocity="0.8"/>
  </joint>
</robot>`;

export const BUILTIN_ROBOTS: { id: string; label: string; urdf: string }[] = [
  { id: 'arm', label: '6-Axis Arm + Gripper (URDF)', urdf: SAMPLE_URDF_ARM },
  { id: 'agv', label: 'Warehouse AGV + LiDAR (URDF)', urdf: SAMPLE_URDF_AGV },
  { id: 'gripper', label: 'Pneumatic Gripper Twin (URDF)', urdf: SAMPLE_URDF_GRIPPER },
];

export function parseUrdfXml(xmlText: string): ParsedUrdfRobot {
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(xmlText, 'application/xml');
    const robotEl = doc.querySelector('robot');
    if (!robotEl) {
      return {
        name: 'custom_robot',
        sourceFormat: 'URDF',
        links: [],
        joints: [],
        rawXml: xmlText,
      };
    }

    const name = robotEl.getAttribute('name') || 'forge_robot';
    const links: ParsedUrdfLink[] = Array.from(robotEl.querySelectorAll('link')).map((el) => {
      const box = el.querySelector('visual geometry box');
      const cyl = el.querySelector('visual geometry cylinder');
      const sph = el.querySelector('visual geometry sphere');
      let geometryType = 'empty';
      let sizeLabel = 'frame only';
      if (box) {
        geometryType = 'box';
        sizeLabel = `${box.getAttribute('size') || '1 1 1'} m`;
      } else if (cyl) {
        geometryType = 'cylinder';
        sizeLabel = `r=${cyl.getAttribute('radius') || '?'}m · l=${cyl.getAttribute('length') || '?'}m`;
      } else if (sph) {
        geometryType = 'sphere';
        sizeLabel = `r=${sph.getAttribute('radius') || '?'}m`;
      }
      return {
        name: el.getAttribute('name') || 'link',
        geometryType,
        sizeLabel,
      };
    });

    const joints: ParsedUrdfJoint[] = Array.from(robotEl.querySelectorAll('joint')).map((el) => {
      const parent = el.querySelector('parent')?.getAttribute('link') || '';
      const child = el.querySelector('child')?.getAttribute('link') || '';
      const axis = el.querySelector('axis')?.getAttribute('xyz') || '0 0 1';
      const limit = el.querySelector('limit');
      return {
        name: el.getAttribute('name') || 'joint',
        type: el.getAttribute('type') || 'fixed',
        parent,
        child,
        axis,
        lower: limit?.getAttribute('lower') ?? undefined,
        upper: limit?.getAttribute('upper') ?? undefined,
      };
    });

    return {
      name,
      sourceFormat: 'URDF',
      links,
      joints,
      rawXml: xmlText,
    };
  } catch {
    return {
      name: 'parse_error',
      sourceFormat: 'URDF',
      links: [],
      joints: [],
      rawXml: xmlText,
    };
  }
}

export function generateFactoryUsda(
  project: ForgeProject,
  robotName: string,
  armAngles: { j1: number; j2: number; j3: number; j4: number; grip: number },
  agvPose: { x: number; z: number; yawDeg: number }
): string {
  const safeName = robotName.replace(/[^a-zA-Z0-9_]/g, '_') || 'ForgeRobot';
  const entityPrims = project.entities
    .slice(0, 12)
    .map((e) => {
      const safeId = e.id.replace(/[^a-zA-Z0-9_]/g, '_');
      return `        def Xform "${safeId}" (
            doc = "${e.name.replace(/"/g, "'")} (${e.kind})"
        )
        {
            double3 xformOp:translate = (${e.transform.position[0].toFixed(2)}, ${e.transform.position[1].toFixed(2)}, ${e.transform.position[2].toFixed(2)})
            float3 xformOp:rotateXYZ = (${e.transform.rotation[0].toFixed(1)}, ${e.transform.rotation[1].toFixed(1)}, ${e.transform.rotation[2].toFixed(1)})
            float3 xformOp:scale = (${e.transform.scale[0].toFixed(2)}, ${e.transform.scale[1].toFixed(2)}, ${e.transform.scale[2].toFixed(2)})
            uniform token[] xformOpOrder = ["xformOp:translate", "xformOp:rotateXYZ", "xformOp:scale"]
        }`;
    })
    .join('\n\n');

  return `#usda 1.0
(
    defaultPrim = "ForgeFactory"
    upAxis = "Y"
    metersPerUnit = 1.0
    doc = "Exported from ForgeView Robotics Lab — ${project.name.replace(/"/g, "'")}"
)

def Xform "ForgeFactory"
{
    def Xform "AGV_Unit"
    {
        double3 xformOp:translate = (${agvPose.x.toFixed(2)}, 0.0, ${agvPose.z.toFixed(2)})
        float3 xformOp:rotateXYZ = (0, ${agvPose.yawDeg.toFixed(1)}, 0)
        uniform token[] xformOpOrder = ["xformOp:translate", "xformOp:rotateXYZ"]

        def Cylinder "LiDAR_Sensor"
        {
            double height = 0.18
            double radius = 0.14
            double3 xformOp:translate = (0, 0.72, 0)
            uniform token[] xformOpOrder = ["xformOp:translate"]
        }
    }

    def Xform "${safeName}_DigitalTwin"
    {
        custom float joint:j1_waist_deg = ${armAngles.j1.toFixed(1)}
        custom float joint:j2_shoulder_deg = ${armAngles.j2.toFixed(1)}
        custom float joint:j3_elbow_deg = ${armAngles.j3.toFixed(1)}
        custom float joint:j4_wrist_deg = ${armAngles.j4.toFixed(1)}
        custom float gripper:open_percent = ${armAngles.grip.toFixed(0)}
    }

    def Scope "SceneEntities"
    {
${entityPrims}
    }
}
`;
}

export function downloadTextFile(filename: string, content: string, mime = 'text/plain'): void {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
