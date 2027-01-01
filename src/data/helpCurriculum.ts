import { WorkspaceTab } from '../types/forge';

export interface GuideStepItem {
  title: string;
  titleAr: string;
  detail: string;
  detailAr: string;
}

export interface GuideChapter {
  id: string;
  number: string;
  title: string;
  titleAr: string;
  summary: string;
  summaryAr: string;
  analogyTitle: string;
  analogyTitleAr: string;
  analogyText: string;
  analogyTextAr: string;
  imageSrc: string;
  imageAlt: string;
  steps: GuideStepItem[];
  proTip: string;
  proTipAr: string;
  tryTab: WorkspaceTab;
  tryLabel: string;
  tryLabelAr: string;
}

export const GUIDE_CHAPTERS: GuideChapter[] = [
  {
    id: 'ch-overview',
    number: '01',
    title: 'How a 3D Game Editor Works (From Zero)',
    titleAr: 'كيف يعمل محرك الألعاب الثلاثي الأبعاد؟ (من الصفر تماماً)',
    summary:
      'Every 3D game is built from three synchronized panels: the Hierarchy (list of everything in the world), the 3D Viewport (where you see and move objects), and the Inspector (where you edit numbers and properties).',
    summaryAr:
      'أي لعبة ثلاثية الأبعاد تتكون من 3 أقسام رئيسية مترابطة: قائمة العناصر (Hierarchy) التي تعرض كل ما في العالم، نافذة المشهد (3D Viewport) التي ترى وتُحرك فيها الأشياء، ولوحة الخصائص (Inspector) التي تعدّل فيها تفاصيل كل عنصر.',
    analogyTitle: 'Think of It Like a Movie Set',
    analogyTitleAr: 'تشبيه بسيط: تخيل أنك مخرج فيلم سينمائي',
    analogyText:
      'The Hierarchy is your cast & props sheet. The 3D Viewport is the physical stage. The Inspector is the control desk adjusting each actor’s speed, costume color, or spotlight brightness.',
    analogyTextAr:
      'قائمة Hierarchy هي ورقة الممثلين والديكور، نافذة 3D Viewport هي خشبة المسرح نفسها، ولوحة Inspector هي غرفة التحكم التي تغير منها لون الملابس أو شدة الإضاءة أو سرعة البطل.',
    imageSrc: '/src/assets/images/guide_editor_overview_1798232284630.jpg',
    imageAlt: '3D Game Engine Workspace Diagram showing Hierarchy, Viewport, and Inspector',
    steps: [
      {
        title: '1. Look at the Left Panel (Hierarchy)',
        titleAr: '1. انظر إلى القائمة اليسرى (Hierarchy)',
        detail:
          'Every character, crate, tree, coin, light, and camera in the current level lives here. Click any row to select it, click the Eye icon to hide/show it, or use + buttons to spawn new objects.',
        detailAr:
          'كل شخصية أو صندوق أو شجرة أو عملة ذهبية أو إضاءة أو كاميرا في المرحلة تظهر هنا. اضغط على أي اسم لاختياره، واضغط على علامة العين لإخفائه أو إظهاره، أو اضغط أزرار (+) لإضافة عناصر جديدة.',
      },
      {
        title: '2. Orbit & Inspect in the Center (3D Viewport)',
        titleAr: '2. تحرك داخل المشهد في المنتصف (3D Viewport)',
        detail:
          'Hold Left Mouse Drag on empty space to orbit around the world, Right Drag to pan sideways, and Mouse Wheel to zoom in/out. Press F at any time to center the camera on your selected object.',
        detailAr:
          'اسحب بزر الفأرة الأيسر في الفراغ للدوران حول المشهد، وبزر الفأرة الأيمن للتحريك الجانبي، وعجلة الفأرة للتقريب والتبعيد. واضغط حرف F من الكيبورد في أي وقت للتركيز على العنصر المختار.',
      },
      {
        title: '3. Edit Details on the Right (Inspector)',
        titleAr: '3. عدّل المواصفات من اليمين (Inspector)',
        detail:
          'Whenever you select an object, the Inspector reveals its Name, Transform (Position, Rotation, Scale), Material preset, and special powers like Move Speed, Jump Force, or Collectible points.',
        detailAr:
          'بمجرد اختيار أي عنصر، تعرض لوحة اليمين اسمه، وموقعه (Position)، ودورانه (Rotation)، وحجمه (Scale)، وخامته (Material)، وقدراته الخاصة مثل سرعة الحركة أو قوة القفز أو نقاط العملة.',
      },
      {
        title: '4. Press Play (Ctrl+P) to Test Your Game Live',
        titleAr: '4. اضغط Play (أو Ctrl+P) لتجربة اللعبة فوراً',
        detail:
          'At any moment, click Play in the menu bar. You immediately control the Player character with WASD / Arrow Keys, Sprint with Shift, and Jump with Space!',
        detailAr:
          'في أي لحظة يمكنك الضغط على زر Play لتتحول نافذة التصميم إلى لعبة حقيقية! تحكم بالبطل عبر أزرار WASD أو الأسهم، واضغط Shift للجري وSpace للقفز.',
      },
    ],
    proTip: 'Made a mistake? Press Ctrl+Z to Undo or Ctrl+Y to Redo—you can never break your project.',
    proTipAr: 'أخطأت في خطوة؟ اضغط Ctrl+Z للتراجع فوراً أو Ctrl+Y للإعادة—لا تخف أبداً من التجربة!',
    tryTab: 'editor',
    tryLabel: 'Open 3D Editor Now',
    tryLabelAr: 'افتح المحرر 3D الآن',
  },
  {
    id: 'ch-transforms',
    number: '02',
    title: '3D Coordinates & Transform Gizmos (X, Y, Z)',
    titleAr: 'فهم الأبعاد الثلاثة X, Y, Z وأدوات التحريك (Gizmos)',
    summary:
      'In 2D drawings you only have Left/Right (X) and Up/Down (Y). In 3D games we add Depth Forward/Backward (Z). Color-coded arrows let you move, rotate, and resize anything precisely.',
    summaryAr:
      'في الرسم العادي (2D) يوجد اتجاهان فقط: يمين/يسار (X) وفوق/تحت (Y). في الألعاب ثلاثية الأبعاد نضيف بُعداً ثالثاً هو العمق للأمام/الخلف (Z). الأسهم الملونة تمكنك من تحريك وتدوير وتكبير أي جسم بدقة.',
    analogyTitle: 'Color Code You Will Never Forget',
    analogyTitleAr: 'قاعدة الألوان الذهبية للمحاور الثلاثة',
    analogyText:
      'Red = X (Left / Right). Green = Y (Up / Down into the sky). Blue = Z (Forward / Backward). Remember RGB = XYZ!',
    analogyTextAr:
      'الأحمر = X (يمين ويسار)، الأخضر = Y (أعلى وأسفل نحو السماء والأرض)، الأزرق = Z (أمام وخلف). تذكر دائماً RGB = XYZ!',
    imageSrc: '/src/assets/images/guide_gizmo_transforms_1798232283686.jpg',
    imageAlt: '3D Transform Gizmos showing Move, Rotate, and Scale in X Y Z axes',
    steps: [
      {
        title: 'Move / Translate (Key W)',
        titleAr: 'أداة التحريك Move (مفتاح W)',
        detail:
          'Displays 3 straight colored arrows. Drag the green Y arrow up to lift a platform into the air, or drag red/blue arrows to slide characters across the floor.',
        detailAr:
          'تُظهر 3 أسهم ملونة مستقيمة. اسحب السهم الأخضر للأعلى لرفع منصة في الهواء، أو اسحب السهم الأحمر والأزرق لتحريك الشخصيات على الأرض.',
      },
      {
        title: 'Rotate (Key E)',
        titleAr: 'أداة التدوير Rotate (مفتاح E)',
        detail:
          'Displays 3 colored rings. Drag the green ring to spin a character or doorway left and right so it faces the player.',
        detailAr:
          'تُظهر 3 حلقات دائرية ملونة. اسحب الحلقة الخضراء لتدوير شخصية أو بوابة يميناً ويساراً لتواجه اللاعب.',
      },
      {
        title: 'Scale / Resize (Key R)',
        titleAr: 'أداة التحجيم Scale (مفتاح R)',
        detail:
          'Displays 3 cube handles. Stretch a wall wider along X, make a boss titan 2x taller, or flatten a cube into a wide bridge platform.',
        detailAr:
          'تُظهر 3 مقابض بمكعبات صغيرة. يمكنك تمديد جدار أفقياً، أو مضاعفة حجم زعيم اللعبة ليصبح عملاقاً، أو تسطيح مكعب ليصبح جسراً عريضاً.',
      },
      {
        title: 'World vs Local & Grid Snapping',
        titleAr: 'الفضاء العالمي World مقابل المحلي Local ومحاذاة الشبكة',
        detail:
          'Turn on Snap in the toolbar to lock movement to clean grid steps—essential for lining up walls and platforms without gaps.',
        detailAr:
          'فعّل زر Snap من الشريط العلوي لتتحرك الأجسام بخطوات منتظمة على الشبكة، وهو أمر مثالي لرص الجدران والمنصات دون فراغات.',
      },
    ],
    proTip: 'Press Q for Hand Pan mode when you only want to look around without accidentally moving objects.',
    proTipAr: 'اضغط Q لتفعيل وضع اليد (Hand Mode) عندما تريد التجول بالكاميرا فقط دون تحريك أي جسم بالخطأ.',
    tryTab: 'editor',
    tryLabel: 'Practice Gizmos in Viewport',
    tryLabelAr: 'جرّب الأسهم في المحرر',
  },
  {
    id: 'ch-materials-lighting',
    number: '03',
    title: 'Materials (PBR), Textures & Lighting Moods',
    titleAr: 'الماتريالز (الخامات الواقعية PBR) والإضاءة والأجواء',
    summary:
      'A 3D shape alone looks like blank clay. Materials give it surface realism (metal, brick, wood, glass, glowing neon), while Lights & Fog give the world emotion and depth.',
    summaryAr:
      'المجسم بدون خامة يشبه الصلصال الأبيض. الماتريالز (Materials) تعطي السطح واقعيته (معدن، طوب، خشب، زجاج، نيون متوهج)، بينما تمنح الإضاءة والضباب للمشهد الجو الدرامي والعمق.',
    analogyTitle: 'Shape vs Paint vs Sunlight',
    analogyTitleAr: 'الفرق بين المجسم والخامة والإضاءة',
    analogyText:
      'Mesh is the skeleton/clay shape. Material is the skin (shiny chrome vs rough brick). Light is the sun or lamp bouncing off that skin.',
    analogyTextAr:
      'المجسم (Mesh) هو الشكل الهيكلي، الخامة (Material) هي الجلد أو الطلاء (حديد لامع أم طوب خشن)، والإضاءة (Light) هي الشمس أو المصباح الذي ينعكس على هذا السطح.',
    imageSrc: '/src/assets/images/guide_pbr_lighting_1798232284318.jpg',
    imageAlt: 'Three PBR material spheres: brushed metal, rough clay brick, and clear glass under studio lighting',
    steps: [
      {
        title: 'Base Color (Albedo) & Texture Maps',
        titleAr: 'اللون الأساسي وخرائط السطح (Albedo & Normal Map)',
        detail:
          'Albedo sets the main color or pattern (brick, timber, carbon). Normal Map fakes tiny 3D surface bumps like brick mortar grooves without slowing performance.',
        detailAr:
          'خاصية Albedo تحدد اللون أو النقش (طوب، خشب، كربون). أما Normal Map فتُظهر بروزات وتفاصيل السطح الدقيقة (كفواصل الطوب) ثلاثية الأبعاد دون إبطاء الجهاز.',
      },
      {
        title: 'Metalness & Roughness Sliders',
        titleAr: 'المعدنية (Metalness) والخشونة (Roughness)',
        detail:
          'High Metalness (0.85) + Low Roughness (0.2) creates chrome or polished gold. Zero Metalness + High Roughness (0.85) creates matte stone or fabric.',
        detailAr:
          'معدنية عالية (0.85) مع خشونة منخفضة (0.2) تصنع الكروم أو الذهب اللامع. بينما معدنية صفر وخشونة عالية (0.85) تصنع الحجر المطفي أو القماش.',
      },
      {
        title: 'Emissive Glow & Rendering Modes',
        titleAr: 'التوهج الذاتي (Emissive) وأوضاع الشفافية',
        detail:
          'Emissive makes surfaces glow in the dark like lava or neon signs. Use Transparent for glass windows or Cutout for chain-link grilles.',
        detailAr:
          'خاصية Emissive تجعل السطح يشع ضوءاً في الظلام كالحمم أو النيون. استخدم وضع Transparent للزجاج وCutout للشبكات المثقبة.',
      },
      {
        title: '3 Types of Lights + Sky & Fog',
        titleAr: 'أنواع الإضاءات الثلاثة + السماء والضباب',
        detail:
          'Directional Light acts like the Sun lighting everything equally. Point Light radiates like a bulb in all directions. Spot Light shines a focused cone like a flashlight.',
        detailAr:
          'الضوء الاتجاهي (Directional) يشبه الشمس، الضوء النقطي (Point) يشبه المصباح الدائري، والكشاف (Spot) يركز مخروط ضوء مثل مصباح المسرح أو السيارة.',
      },
    ],
    proTip: 'In the Workflow Library, try the "3-Point Studio Lighting" or "Cyberpunk Neon Night" workflow in 1 click!',
    proTipAr: 'في مكتبة الوورك فلو يمكنك تطبيق "إضاءة استوديو ثلاثية" أو "ليل النيون" بضغطة زر واحدة لترى الفرق فوراً.',
    tryTab: 'materials',
    tryLabel: 'Open Materials Studio',
    tryLabelAr: 'افتح استوديو الماتريالز',
  },
  {
    id: 'ch-physics-mecanim',
    number: '04',
    title: 'Characters, Mecanim Animation & Game Physics',
    titleAr: 'الشخصيات والأنيميشن (Mecanim) وقوانين الفيزياء',
    summary:
      'Characters aren’t static statues—they walk, sprint, jump, patrol, and obey gravity. Colliders prevent objects from passing through floors, while Physics sliders tune how heavy or bouncy your game feels.',
    summaryAr:
      'الشخصيات ليست تماثيل ثابتة—فهي تمشي وتجري وتقفز وتقوم بدوريات وتخضع للجاذبية. أغلفة التصادم (Colliders) تمنع سقوط اللاعب من الأرضية، وإعدادات الفيزياء تحدد ثقل الشخصية وارتفاع القفز.',
    analogyTitle: 'Invisible Force-Field + Puppet Strings',
    analogyTitleAr: 'درع التصادم الوهمي + خيوط تحريك الدمية',
    analogyText:
      'A Capsule Collider is an invisible pill-shaped shield around your hero that hits platforms. Mecanim is the puppet master blending Idle → Walk → Run → Jump smoothly.',
    analogyTextAr:
      'غلاف Collider هو درع كبسولي شفاف يحيط بالبطل ليصطدم بالمنصات دون أن يخترقها. ونظام Mecanim هو المحرك الذي ينتقل بسلاسة بين الوقوف والمشي والجري والقفز.',
    imageSrc: '/src/assets/images/guide_physics_rig_1798232286406.jpg',
    imageAlt: 'Character wearing green capsule collider jumping along parabolic trajectory with gravity vector',
    steps: [
      {
        title: 'Player vs NPC vs Enemy Roles',
        titleAr: 'أدوار الشخصيات: لاعب (Player) أم صديق (NPC) أم عدو (Enemy)',
        detail:
          'Set one character’s Role to "Player" so WASD and Spacebar control it. Set Enemies to "Patrol: ON" with a Patrol Radius so they guard areas automatically!',
        detailAr:
          'اختر شخصية واحدة بدور Player لتتحكم بها بلوحة المفاتيح. واجعل الأعداء في وضع Patrol ليقوموا بدوريات حراسة أوتوماتيكية حول مواقعهم.',
      },
      {
        title: 'Gravity (g) & Jump Force',
        titleAr: 'الجاذبية (Gravity) وقوة القفز (Jump Force)',
        detail:
          'Earth gravity is 9.81 m/s². Lower it to ~3.8 for floaty Moon jumps, or raise it to ~14.2 with higher Jump Force for fast snappy Mario-style platforming.',
        detailAr:
          'جاذبية الأرض هي 9.81. خفضها إلى 3.8 يمنح قفزاً فضائياً بطيئاً، ورفعها إلى 14.2 مع زيادة قوة القفز يعطي إحساس ألعاب المنصات السريعة.',
      },
      {
        title: 'Bounciness (Restitution) & Friction',
        titleAr: 'الارتداد المطاطي (Bounciness) والاحتكاك',
        detail:
          'Set Bounciness above 0.4 in the Levels & Physics panel to make characters bounce off the ground like trampolines during Play Mode!',
        detailAr:
          'رفع قيمة Bounciness فوق 0.4 في لوحة الفيزياء يجعل اللاعب يرتد للأعلى عند ملامسة الأرض مثل الترامبولين أثناء اللعب.',
      },
      {
        title: 'Mecanim Animator Layers & IK',
        titleAr: 'طبقات الأنيميشن Mecanim وتوجيه الرأس IK',
        detail:
          'Open the Mecanim button in the Editor menu bar to blend State Machines, Avatar Masks (wave arm while walking), and Inverse Kinematics LookAt.',
        detailAr:
          'افتح أداة Mecanim من شريط الأدوات لتجربة شجرة الحالات، ودمج حركة اليد أثناء المشي (Avatar Mask)، ونظر الرأس التلقائي (IK).',
      },
    ],
    proTip: 'Always turn on Gizmos in the Viewport to see the green Collider Capsule and yellow Patrol Radius ring.',
    proTipAr: 'اترك خيار Gizmos مفعلاً في المشهد لترى الكبسولة الخضراء للتصادم وحلقة مسار الدورية للأعداء.',
    tryTab: 'workflows',
    tryLabel: 'Tune Physics & Levels',
    tryLabelAr: 'اضبط الفيزياء والمستويات',
  },
  {
    id: 'ch-visual-workflow',
    number: '05',
    title: 'Visual Logic, Node Workflows & Multi-Level Design',
    titleAr: 'القواعد التفاعلية والوورك فلو المرئي وتعدد المستويات',
    summary:
      'You don’t need to write code to make your game interactive! Connect Triggers to Actions in Logic, and use the Visual Workflow Studio to inspect node graphs or chain whole game systems together.',
    summaryAr:
      'لا تحتاج لكتابة كود برمجي لجعل لعبتك تفاعلية! اربط الأحداث (Triggers) بالأوامر (Actions) في اللوجيك، واستخدم الفزيال وورك فلو لرؤية تدفق العقد أو ربط سلسلة بناء لعبة كاملة بضغطة زر.',
    analogyTitle: 'Cause & Effect Recipe Cards',
    analogyTitleAr: 'قاعدة السبب والنتيجة (إذا حدث كذا ← افعل كذا)',
    analogyText:
      'Every game rule reads like a plain sentence: "WHEN Player collects Victory Orb → SHOW Banner Stage Cleared! +500 Bonus". Visual Workflows bundle multiple rules and objects into reusable recipes.',
    analogyTextAr:
      'كل قاعدة في اللعبة تُقرأ كجملة بسيطة: "عندما يجمع اللاعب جوهرة الفوز ← أظهر رسالة إتمام المرحلة وأضف 500 نقطة". والوورك فلو يجمع هذه الخطوات في مخطط عقدي مرئي جاهز.',
    imageSrc: '/src/assets/images/guide_visual_workflow_1798232286939.jpg',
    imageAlt: 'Node-based Visual Workflow graph showing Trigger Input flowing through Logic and Physics into 3D Output',
    steps: [
      {
        title: '1. Explore Node Graphs in Visual Workflow',
        titleAr: '1. تصفح مخططات العقد في الفزيال وورك فلو',
        detail:
          'Open Workflows → Visual Workflow. Select any workflow on the left to inspect its interactive node graph—drag nodes, click a node to see its exact parameters, and hit Run Visual Graph!',
        detailAr:
          'افتح Workflows ثم الفزيال وورك فلو. اختر أي مسار من اليسار لترى عقده وأسلاكه التفاعلية، اسحب العقد أو اضغط على أي عقدة لفحص قيمها، ثم اضغط تشغيل.',
      },
      {
        title: '2. Chain Multiple Workflows Into a Complete Game',
        titleAr: '2. اربط عدة مسارات معاً في سلسلة واحدة (Chain Builder)',
        detail:
          'Switch to Visual Chain Builder, click (+) on Level → Lighting → Hero → Enemies → Coins → Goal Gate, and press Execute Chain to build a complete playable stage automatically.',
        detailAr:
          'انتقل إلى وضع السلسلة المرئية، أضف مستوى + إضاءة + بطل + أعداء + عملات + بوابة نهاية، ثم اضغط تنفيذ السلسلة لبناء مرحلة كاملة تلقائياً.',
      },
      {
        title: '3. Manage Multiple Levels Independently',
        titleAr: '3. إدارة المستويات المتعددة (Levels Stack)',
        detail:
          'Each Level stores its own entities, sky mood, active camera, logic rules, and gravity! Switch between Level 01, Neon Rooftop, Obsidian Vault, or Orbital Zero-G from the Editor bar.',
        detailAr:
          'كل مستوى يحفظ كائناته وإضاءته وكاميراته وقواعده وفيزياءه بشكل مستقل. يمكنك التنقل بين المستويات مباشرة من الشريط العلوي داخل المحرر.',
      },
    ],
    proTip: 'Try chaining "Neon Rooftop" + "Wave Survival Loop" + "Bind Audio SFX" for an instant action stage!',
    proTipAr: 'جرّب دمج مسار "أسطح النيون" مع "حلقة البقاء" و"ربط الصوتيات" لإنشاء مرحلة أكشن متكاملة في ثوانٍ.',
    tryTab: 'workflows',
    tryLabel: 'Open Visual Workflow Studio',
    tryLabelAr: 'افتح الفزيال وورك فلو',
  },
  {
    id: 'ch-studios-export',
    number: '06',
    title: 'All Specialized Studios & Exporting Your Final Game',
    titleAr: 'دليل استوديوهات التطبيق المتخصصة وتصدير لعبتك النهائية',
    summary:
      'Beyond the core 3D Editor, ForgeView includes specialized studios for AI Prompting, Automation Factories, 2D Platformers, Vehicle Arenas, Robotics Twins, and 1-Click Engine Packaging.',
    summaryAr:
      'إلى جانب المحرر الرئيسي، يضم التطبيق استوديوهات متخصصة لبناء الألعاب بالذكاء الاصطناعي (Spark)، وألعاب المصانع، وألعاب 2D، وحلبات السيارات، والروبوتات، وتصدير المشروع النهائي الجاهز.',
    analogyTitle: 'Every Tool Under One Roof',
    analogyTitleAr: 'كل أدوات الإنتاج في مكان واحد',
    analogyText:
      'Whether you want a 2D sprite game, a 3D factory automation puzzle, or a downloadable Unity/Bevy/Unreal project folder, every studio connects right back into your project.',
    analogyTextAr:
      'سواء كنت تريد لعبة 2D، أو لعبة مصانع وسيور نقل ثلاثية الأبعاد، أو حزمة مشروع كاملة لمحرك Unity أو Unreal أو Rust/Bevy، كل الاستوديوهات مترابطة مع بعضها.',
    imageSrc: '/src/assets/images/guide_export_engines_1798232287017.jpg',
    imageAlt: '3D Game Island connected to cross-platform Unity, Rust Bevy, and Unreal build packages',
    steps: [
      {
        title: 'Spark & AI Tabs (Create with Plain Text)',
        titleAr: 'استوديو Spark والذكاء الاصطناعي (اصنع بوصف نصي)',
        detail:
          'Describe a scene ("neon arena with 3 patrol robots and coins") or generate WebAudio sound effects and WebGPU shaders without writing code.',
        detailAr:
          'اكتب ما تتخيله بالكلمات ليتم بناء العناصر أو توليد المؤثرات الصوتية ومظللات WebGPU في لحظات.',
      },
      {
        title: 'Factory, Arena, 2D Studio & Robotics',
        titleAr: 'استوديوهات المصانع، الحلبة، 2D، والروبوتات',
        detail:
          'Build conveyor-belt alchemy factories (Factory), customize demolition cars (Arena), slice 2D sprite sheets (2D Studio), or simulate URDF robots (Robotics).',
        detailAr:
          'صمم خطوط إنتاج ومصانع (Factory)، أو حلبة سيارات تصادم (Arena)، أو لعبة ثنائية الأبعاد (2D Studio)، أو روبوتات صناعية (Robotics).',
      },
      {
        title: 'Export Package (Unity 6, Rust Bevy, Unreal 5)',
        titleAr: 'تصدير المشروع النهائي (Export)',
        detail:
          'Click the blue Export button in the top-right corner (or open the Export tab) to inspect generated C#/Rust/C++ source files and download a ready-to-build ZIP project!',
        detailAr:
          'اضغط زر التصدير الأزرق في أعلى اليمين أو تبويب Export لمعاينة الأكواد المولدة وتنزيل حزمة المشروع الكاملة بصيغة ZIP لفتحها في Unity أو Unreal أو Rust.',
      },
    ],
    proTip: 'Run the Stage 06 QA Checklist in Workflows → Start-to-Finish (1→6) before exporting your final ZIP!',
    proTipAr: 'تأكد من مراجعة قائمة الفحص النهائي في المرحلة 06 من مسار صناعة اللعبة (1←6) قبل تنزيل النسخة النهائية.',
    tryTab: 'rust',
    tryLabel: 'Open Engine Export Studio',
    tryLabelAr: 'افتح استوديو التصدير',
  },
];

export interface WorkedExampleSpec {
  id: string;
  title: string;
  titleAr: string;
  difficulty: 'Beginner' | 'Intermediate';
  difficultyAr: string;
  whatYouLearn: string;
  whatYouLearnAr: string;
  workflowIds: string[];
}

export const WORKED_EXAMPLES: WorkedExampleSpec[] = [
  {
    id: 'ex-coin-platformer',
    title: 'Example 01 · My First Coin Collector Platformer',
    titleAr: 'مثال 01 · أول لعبة منصات وجمع عملات ذهبية',
    difficulty: 'Beginner',
    difficultyAr: 'مبتدئ تماماً',
    whatYouLearn:
      'Spawns a daylight clear sky, Player Hero + Follow Camera, 5-step parkour platforms, 6 gold coins, and WebAudio SFX triggers.',
    whatYouLearnAr:
      'يجهز إضاءة نهار صافية، بطل لاعب مع كاميرا متابعة، مسار باركور من 5 منصات، 6 عملات ذهبية، وأصوات تفاعلية عند القفز والجمع.',
    workflowIds: [
      'wf-light-daylight-clear',
      'wf-player-hero-rig',
      'wf-parkour-course',
      'wf-coin-ring',
      'wf-vfx-sound-hooks',
    ],
  },
  {
    id: 'ex-moon-space-jump',
    title: 'Example 02 · Low-Gravity Orbital Space Station',
    titleAr: 'مثال 02 · مرحلة القفز الفضائي بالجاذبية المنخفضة',
    difficulty: 'Beginner',
    difficultyAr: 'مبتدئ',
    whatYouLearn:
      'Adds a dedicated Zero-G Orbital Station level (4.2 m/s² gravity), glowing cyan beacons, and a friendly companion scout drone.',
    whatYouLearnAr:
      'يضيف مستوى محطة فضائية بجاذبية منخفضة (4.2) ومنارات نيون مضيئة ودرون مرافق صديق يطير بجانب البطل.',
    workflowIds: [
      'wf-add-level-zerog',
      'wf-vfx-neon-beacons',
      'wf-companion-drone',
    ],
  },
  {
    id: 'ex-puzzle-vault',
    title: 'Example 03 · Secret Switch & Locked Gate Puzzle',
    titleAr: 'مثال 03 · لغز عمود التحكم والبوابة المغلقة',
    difficulty: 'Intermediate',
    difficultyAr: 'متوسط',
    whatYouLearn:
      'Loads the Obsidian Vault dungeon, places a clickable Switch Pillar that hides a Vault Barrier, plus KeyQ beacon light & Quest NPC.',
    whatYouLearnAr:
      'يبني قبواً أثرياً مع عمود تحكم عند النقر عليه يفتح الحاجز المغلق، وإضاءة تعمل بزر Q، وشخصية حارس تعطي تعليمات المهمة.',
    workflowIds: [
      'wf-add-level-vault',
      'wf-loop-key-doors',
      'wf-quest-npc',
    ],
  },
  {
    id: 'ex-boss-wave',
    title: 'Example 04 · Cyberpunk Wave Survival + Titan Boss',
    titleAr: 'مثال 04 · ساحة النيون مع موجات الأعداء والزعيم العملاق',
    difficulty: 'Intermediate',
    difficultyAr: 'متوسط',
    whatYouLearn:
      'Transforms the scene into Cyberpunk Neon Night, spawns 4 wave raiders, an Obsidian Titan Boss, and snappy arcade movement physics.',
    whatYouLearnAr:
      'يحول المشهد لليل النيون، وينشر 4 أعداء مع زعيم مرحلة عملاق وفيزياء أركيد سريعة الاستجابة.',
    workflowIds: [
      'wf-light-cyberpunk',
      'wf-physics-arcade',
      'wf-loop-wave-survival',
      'wf-boss-guardian',
    ],
  },
];

export interface GlossaryEntry {
  term: string;
  termAr: string;
  category: string;
  categoryAr: string;
  definition: string;
  definitionAr: string;
}

export const BEGINNER_GLOSSARY: GlossaryEntry[] = [
  {
    term: 'Hierarchy',
    termAr: 'قائمة العناصر (Hierarchy)',
    category: 'Workspace',
    categoryAr: 'واجهة المحرر',
    definition: 'The complete tree list of every object currently inside your active game level (heroes, walls, lights, cameras).',
    definitionAr: 'القائمة التي تسرد كل كائن موجود حالياً داخل المرحلة المفتوحة (الشخصيات، الجدران، الإضاءات، الكاميرات).',
  },
  {
    term: 'Inspector',
    termAr: 'لوحة الخصائص (Inspector)',
    category: 'Workspace',
    categoryAr: 'واجهة المحرر',
    definition: 'The right-side panel showing editable numbers and toggles (position, color, speed, collider) for whichever object is selected.',
    definitionAr: 'اللوحة الجانبية التي تعدّل منها أرقام وإعدادات العنصر المحدد مثل موقعه وسرعته ولونه.',
  },
  {
    term: 'Transform (Position / Rotation / Scale)',
    termAr: 'التحويل الهندسي (الموقع / الدوران / الحجم)',
    category: '3D Math',
    categoryAr: 'الهندسة ثلاثية الأبعاد',
    definition: 'Three triplets of X, Y, Z numbers telling the engine where an object sits, which angle it faces, and how large it is.',
    definitionAr: 'ثلاث مجموعات أرقام (X, Y, Z) تحدد أين يقع الجسم، وبأي زاوية يدور، وما حجمه.',
  },
  {
    term: 'Gizmo',
    termAr: 'أداة الأسهم (Gizmo)',
    category: '3D Math',
    categoryAr: 'الهندسة ثلاثية الأبعاد',
    definition: 'The interactive Red/Green/Blue arrows, rings, or cubes drawn around a selected object so you can drag it visually.',
    definitionAr: 'الأسهم أو الحلقات الملونة (أحمر/أخضر/أزرق) التي تظهر على العنصر المختار لتحريكه أو تدويره بالفأرة.',
  },
  {
    term: 'Mesh',
    termAr: 'المجسم الهندسي (Mesh)',
    category: '3D Assets',
    categoryAr: 'الأصول ثلاثية الأبعاد',
    definition: 'The 3D surface geometry (triangles/polygons) forming the shape of a crate, robot, coin, or tree before paint is applied.',
    definitionAr: 'الهيكل الهندسي الثلاثي الأبعاد الذي يكوّن شكل الصندوق أو الروبوت أو الشجرة قبل وضع الخامة.',
  },
  {
    term: 'Material (PBR)',
    termAr: 'الخامة الواقعية (Material PBR)',
    category: 'Rendering',
    categoryAr: 'الرسم والإظهار',
    definition: 'Physically Based Rendering surface settings describing color, shininess (roughness), metallic reflection, and glow.',
    definitionAr: 'وصفة سطح تحدد اللون، اللمعان/الخشونة، الانعكاس المعدني، أو التوهج الذاتي للمجسم.',
  },
  {
    term: 'Normal Map',
    termAr: 'خريطة البروز (Normal Map)',
    category: 'Rendering',
    categoryAr: 'الرسم والإظهار',
    definition: 'A texture trick that bends light to create tiny 3D bumps, scratches, or brick grooves without adding heavy polygons.',
    definitionAr: 'خريطة ذكية تجعل السطح يبدو مليئاً بالتضاريس والتفاصيل الدقيقة (كالطوب والخشب) دون إثقال المعالج.',
  },
  {
    term: 'Collider',
    termAr: 'غلاف التصادم (Collider)',
    category: 'Physics',
    categoryAr: 'الفيزياء',
    definition: 'An invisible physical boundary shape (box or capsule) preventing characters from falling through floors or walking through walls.',
    definitionAr: 'غلاف فيزيائي غير مرئي يمنع الشخصيات من اختراق الجدران أو السقوط عبر الأرضية.',
  },
  {
    term: 'Gravity (m/s²)',
    termAr: 'الجاذبية (Gravity)',
    category: 'Physics',
    categoryAr: 'الفيزياء',
    definition: 'Downward pull acceleration. Earth is 9.81; smaller numbers create floaty Moon jumps, larger numbers create heavy fast falls.',
    definitionAr: 'قوة السحب للأسفل؛ على الأرض تساوي 9.81، وكلما قلت ارتفعت القفزة وطالت مدتها في الهواء.',
  },
  {
    term: 'Restitution (Bounciness)',
    termAr: 'الارتداد (Bounciness)',
    category: 'Physics',
    categoryAr: 'الفيزياء',
    definition: 'How much vertical bounce energy is preserved when landing on a surface (0 = solid stop, 0.8 = trampoline bounce).',
    definitionAr: 'مقدار ارتداد الجسم للأعلى عند ملامسة الأرض (صفر يعني توقف تام، و0.8 يعني ارتداد كالمطاط).',
  },
  {
    term: 'Mecanim Animator',
    termAr: 'نظام الحركة (Mecanim Animator)',
    category: 'Animation',
    categoryAr: 'التحريك والأنيميشن',
    definition: 'A visual state-machine controller that blends animations (Idle, Walk, Run, Jump) using numeric or boolean parameters.',
    definitionAr: 'مخطط ذكي يبدّل ويدمج حركات الشخصية (وقوف، مشي، جري، قفز) تلقائياً حسب سرعتها وحالتها.',
  },
  {
    term: 'FOV (Field of View)',
    termAr: 'مجال الرؤية (FOV)',
    category: 'Cameras',
    categoryAr: 'الكاميرات',
    definition: 'Camera lens angle in degrees. Narrow (35°) feels like a telephoto tactical view; wide (65°) feels fast and immersive.',
    definitionAr: 'زاوية عدسة الكاميرا بالدرجات؛ زاوية ضيقة (35) تعطي منظوراً تكتيكياً، وزاوية واسعة (65) تعطي سرعة واتساعاً.',
  },
  {
    term: 'Logic Trigger & Action',
    termAr: 'الحدث والفعل المنطقي (Trigger → Action)',
    category: 'Gameplay',
    categoryAr: 'برمجة اللعب',
    definition: 'No-code gameplay rule: an Event ("When Space pressed" or "When Coin collected") triggers a Result ("Add +100 Score").',
    definitionAr: 'قاعدة برمجية بدون كود: حدث معين (مثل ضغط زر أو جمع عملة) ينفذ نتيجة فورية (مثل زيادة النقاط أو فتح باب).',
  },
  {
    term: 'Visual Workflow Node',
    termAr: 'عقدة الوورك فلو المرئي',
    category: 'Workflows',
    categoryAr: 'الوورك فلو',
    definition: 'A visual building block representing one automated step (spawn hero, tune gravity, add light) wired into a larger game recipe.',
    definitionAr: 'مربع مرئي يمثل خطوة بناء جاهزة (مثل إضافة بطل أو ضبط جاذبية أو إضاءة) يمكن ربطها بغيرها في سلسلة متكاملة.',
  },
];
