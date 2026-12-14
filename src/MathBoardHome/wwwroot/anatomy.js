/* Arabic names for the parts of the human-body models (NIH 3D / HuBMAP Human Reference Atlas, CC BY 4.0).
   Each rule is [pattern on the mesh name, Arabic name, colour, extra]. The first rule that matches wins,
   and the viewer walks up from the touched mesh to its parents until one of them matches. */

const C = {
  artery: "#D23C3C", vein: "#3F6FD1", muscle: "#C8574E", atrium: "#DE7A70", valve: "#F3E3B5",
  bone: "#EEE6D2", cartilage: "#B9D8E8", nerve: "#F2D25C", liver: "#8E3B2E", gut: "#E9A08A", colon: "#D98A6C",
  duct: "#6FBF73", kidney: "#B5473A", calyx: "#E8C26A", lung: "#F0A7A7", airway: "#9CC7DF", gland: "#E4B85C",
};

const HEART = [
  [/left_cardiac_atrium/, "الأذين الأيسر", C.atrium],
  [/right_cardiac_atrium/, "الأذين الأيمن", "#D46A74"],
  [/left_ventricle$/, "البطين الأيسر", C.muscle],
  [/right_ventricle$/, "البطين الأيمن", "#B8555F"],
  [/interventricular_septum/, "الحاجز بين البطينين", "#A23E3A"],
  [/mitral_valve/, "الصمام الثنائي الشرف (التاجي)", C.valve],
  [/tricuspid_valve/, "الصمام الثلاثي الشرف", C.valve],
  [/aortic_valve/, "الصمام الأبهري", C.valve],
  [/pulmonary_valve/, "الصمام الرئوي", C.valve],
  [/papillary_muscle/, "العضلات الحليمية", "#E89A8C"],
  [/ascending_aorta/, "الأبهر الصاعد", C.artery],
  [/aortic_arch/, "قوس الأبهر", C.artery],
  [/descending_aorta/, "الأبهر النازل", C.artery],
  [/brachiocephalic_artery/, "الشريان العضدي الرأسي", C.artery],
  [/common_carotid/, "الشريان السباتي", C.artery],
  [/subclavian_artery/, "الشريان تحت الترقوة", C.artery],
  [/pulmonary_trunk/, "الجذع الرئوي (الشريان الرئوي)", "#5B7FD6"],
  [/pulmonary_artery/, "الشريان الرئوي", "#5B7FD6"],
  [/pulmonary_vein/, "الأوردة الرئوية", "#D85656"],
  [/superior_vena_cava/, "الوريد الأجوف العلوي", C.vein],
  [/inferior_vena_cava/, "الوريد الأجوف السفلي", C.vein],
  [/brachiocephalic_vein/, "الوريد العضدي الرأسي", C.vein],
  [/coronary_artery|descending_artery|marginal|diagonal_branch/, "الشرايين التاجية", "#F05A4F"],
  [/cardiac_vein|coronary_sinus|oblique_vein|vein_of_left_ventricle/, "الأوردة القلبية", "#5C86E0"],
];

const EYE = [
  [/optic_nerve/, "العصب البصري", C.nerve],
  [/dura_mater/, "غلاف العصب البصري", "#E8D9A8"],
  [/cornea_R|cornea$/, "القرنية", "#BFE6F5", { opacity: .45 }],
  [/corneo_scleral/, "الحوف (التقاء القرنية بالصلبة)", "#DCEAF0"],
  [/sclera/, "الصلبة", "#F7F3EA"],
  [/choroid/, "المشيمية", "#7A3B4A"],
  [/fovea/, "النقرة المركزية", "#F4C430"],
  [/macula/, "البقعة الصفراء", "#F2B630"],
  [/optic_disc/, "البقعة العمياء (القرص البصري)", "#FFF2B3"],
  [/ora_serrata/, "الحافة المسنّنة للشبكية", "#E7A35B"],
  [/retina/, "الشبكية", "#F08F5C"],
  [/iris/, "القزحية", "#3D7FB8"],
  [/pupil/, "البؤبؤ (الحدقة)", "#1A1A1A"],
  [/lens/, "العدسة", "#D9F1FF"],
  [/suspensory_ligament/, "الأربطة المعلّقة", "#C8C8C8"],
  [/ciliary_muscle/, "العضلة الهدبية", "#B0506B"],
  [/ciliary/, "الجسم الهدبي", "#9C4A63"],
  [/aqueous_humor/, "السائل المائي", "#CFEFFF", { opacity: .2 }],
  [/vitreous_humor/, "الجسم الزجاجي", "#E3F4FF", { opacity: .2 }],
  [/schlemms_canal|trabecular/, "قناة تصريف السائل المائي", "#6FA8DC"],
  [/palpebral_conjunctiva/, "الملتحمة الجفنية", "#F4C7C3", { hide: true }],
  [/conjunctiva/, "الملتحمة", "#F4C7C3", { opacity: .25 }],
  [/superior_rectus/, "العضلة المستقيمة العلوية", C.muscle],
  [/inferior_rectus/, "العضلة المستقيمة السفلية", C.muscle],
  [/medial_rectus/, "العضلة المستقيمة الإنسية", C.muscle],
  [/lateral_rectus/, "العضلة المستقيمة الوحشية", C.muscle],
  [/superior_oblique/, "العضلة المائلة العلوية", "#B24C42"],
  [/inferior_oblique/, "العضلة المائلة السفلية", "#B24C42"],
];

const URINARY = [
  [/kidney_capsule/, "المحفظة الكلوية", "#C9A79E"],
  [/outer_cortex_of_kidney/, "القشرة", C.kidney],
  [/renal_pyramid/, "الهرم الكلوي (النخاع)", "#7E2E2A"],
  [/renal_papilla/, "الحلمة الكلوية", "#E07E6E"],
  [/renal_column/, "العمود الكلوي", "#C2665A"],
  [/hilum_of_kidney/, "سرّة الكلية", "#D9B8A0"],
  [/minor_calyx/, "الكأس الصغرى", C.calyx],
  [/major_calyx/, "الكأس الكبرى", "#E3B04B"],
  [/renal_pelvis/, "الحوض الكلوي", "#DDA33A"],
  [/^(VH_M_)?ureter_/, "الحالب", "#E6C15A"],
  [/ureteral_orifice/, "فتحة الحالب في المثانة", "#F0D27A"],
  [/trigone/, "مثلث المثانة", "#E6B98F"],
  [/urinary_bladder|bladder/, "المثانة", "#E8C9A0"],
  [/urethra/, "الإحليل (مجرى البول)", "#E2B47F"],
  [/renal_artery/, "الشريان الكلوي", C.artery],
  [/renal_vein/, "الوريد الكلوي", C.vein],
];

const RESPIRATORY = [
  [/thyroid_cartilage/, "الغضروف الدرقي (تفاحة آدم)", C.cartilage],
  [/cricoid/, "الغضروف الحلقي", "#A6CCE0"],
  [/epiglott/, "لسان المزمار", "#8FC1DA"],
  [/arytenoid|corniculate/, "غضاريف الحنجرة الصغيرة", "#A6CCE0"],
  [/tracheal_cartilage/, "حلقات القصبة الهوائية الغضروفية", "#DCEBF3"],
  [/carina/, "نقطة تفرّع القصبة الهوائية", "#7FB2CF"],
  [/^(VH_M_)?trachea$/, "القصبة الهوائية", C.airway],
  [/cartilage_of_the_main/, "غضاريف القصبة الرئيسية", "#DCEBF3"],
  [/cartilage_of/, "غضاريف القصبات", "#DCEBF3"],
  [/left_main_bronchus/, "القصبة الرئيسية اليسرى", "#7FB2CF"],
  [/right_main_bronchus/, "القصبة الرئيسية اليمنى", "#7FB2CF"],
  [/lobar_bronchus|intermediate_bronchus/, "القصبات الفصّية", "#8DBFD8"],
  [/bronch(us|i)$|basal$/, "القصبات", C.airway],
  [/hilum/, "سرّة الرئة", "#C98A8A"],
  [/right_(apical|posterior|anterior)_bronchopulmonary/, "الفص العلوي للرئة اليمنى", "#F2A9A0"],
  [/right_(lateral|medial)_bronchopulmonary/, "الفص الأوسط للرئة اليمنى", "#E8919A"],
  [/right_.*(basal|superior)_bronchopulmonary/, "الفص السفلي للرئة اليمنى", "#F4BBA8"],
  [/left_(apical|posterior|anterior|lingula.*)_bronchopulmonary/, "الفص العلوي للرئة اليسرى", "#F2A9A0"],
  [/left_.*(basal|superior)_bronchopulmonary/, "الفص السفلي للرئة اليسرى", "#F4BBA8"],
];

const DIGESTIVE = [
  [/ligament/, "أربطة الكبد", "#C7A79C"],
  [/caudate_lobe/, "الفص المذنّب للكبد", "#9B4535"],
  [/quadrate_lobe/, "الفص المربّع للكبد", "#9B4535"],
  [/liver|hepatis|diaphragmatic_surface|^(VH_M_)?(right|left)_[a-z]+_segment$/, "الكبد", C.liver],
  [/gallbladder/, "المرارة (الحويصلة الصفراوية)", "#4FA64F"],
  [/cystic_duct/, "القناة المرارية", C.duct],
  [/hepatic_duct/, "القناة الكبدية", C.duct],
  [/common_bile_duct/, "القناة الصفراوية المشتركة", C.duct],
  [/pancreatic_duct|santorini/, "قناة البنكرياس", "#7CC08A"],
  [/ampulla/, "مصبّ العصارة الصفراوية والبنكرياسية", "#9ED19A"],
  [/pancrea/, "البنكرياس", "#E8C36A"],
  [/duodenum|duodenal/, "الاثنا عشر", "#F0AE8F"],
  [/jejunum/, "الصائم", C.gut],
  [/ileum/, "اللفائفي", "#E39880"],
  [/ileocecal/, "الصمام اللفائفي الأعوري", "#D07A5E"],
  [/caecum/, "الأعور", C.colon],
  [/appendix/, "الزائدة الدودية", "#C9684C"],
  [/ascending_colon|hepatic_flexure/, "القولون الصاعد", C.colon],
  [/transverse_colon/, "القولون المستعرض", C.colon],
  [/descending_colon|splenic_flexure/, "القولون النازل", C.colon],
  [/sigmoid_colon/, "القولون السيني", C.colon],
  [/rectum/, "المستقيم", "#C9725A"],
];

/* the whole-body model is shown organ by organ; these name the organ-level groups */
const BODY = [
  [/VH_M_skin|integumentary/, "الجلد", "#9CC9F0", { system: "skin" }],
  [/Allen_brain/, "الدماغ", "#F0A08C", { system: "nervous" }],
  [/spinal_cord/, "الحبل الشوكي", C.nerve, { system: "nervous" }],
  [/optic_nerve|nerves_of_eye|dura_mater/, "العصب البصري", C.nerve, { system: "nervous" }],
  [/VH_M_eyes|VH_M_eye_/, "العين", "#F2F2F2", { system: "nervous" }],
  [/VH_M_heart$/, "القلب", "#C8443E", { system: "circulatory" }],
  [/blood_vasculature_of_heart/, "الشريان الأبهر والأوعية الكبيرة", C.artery, { system: "circulatory" }],
  [/blood_vasculature/, "الأوعية الدموية", "#D9534F", { system: "circulatory" }],
  [/VH_M_lungs/, "الرئتان", C.lung, { system: "respiratory" }],
  [/VH_M_larynx/, "الحنجرة", C.cartilage, { system: "respiratory" }],
  [/tracheobronchial/, "القصبة الهوائية والقصبات", C.airway, { system: "respiratory" }],
  [/VH_M_liver/, "الكبد", C.liver, { system: "digestive" }],
  [/VH_M_gallbladder/, "المرارة", "#4FA64F", { system: "digestive" }],
  [/VH_M_pancreas/, "البنكرياس", "#E8C36A", { system: "digestive" }],
  [/biliary_tree/, "القنوات الصفراوية", C.duct, { system: "digestive" }],
  [/small_intestine/, "الأمعاء الدقيقة", C.gut, { system: "digestive" }],
  [/VH_M_colon/, "الأمعاء الغليظة", C.colon, { system: "digestive" }],
  [/palatine_tonsil/, "اللوزتان", "#E58FA0", { system: "lymphatic" }],
  [/VH_M_kidney$/, "الكليتان", C.kidney, { system: "urinary" }],
  [/renal_pelvis_ureter/, "الحالبان", "#E6C15A", { system: "urinary" }],
  [/urinary_bladder/, "المثانة", "#E8C9A0", { system: "urinary" }],
  [/VH_M_urethra|other_urethra/, "الإحليل", "#E2B47F", { system: "urinary" }],
  [/VH_M_spleen/, "الطحال", "#7D3C98", { system: "lymphatic" }],
  [/VH_M_thymus/, "الغدة الزعترية", "#E4B85C", { system: "lymphatic" }],
  [/VH_M_vertebrae/, "العمود الفقري (الفقرات)", C.bone, { system: "skeletal" }],
  [/VH_M_pelvis/, "عظام الحوض", "#E6DCC2", { system: "skeletal" }],
  [/VH_M_lower_limb/, "عظام الرجل", "#F1EAD8", { system: "skeletal" }],
  [/VH_M_hyoid/, "العظم اللامي", C.bone, { system: "skeletal" }],
];

const BODY_SYSTEMS = [
  { id: "skeletal", name: "الجهاز الهيكلي", color: C.bone },
  { id: "nervous", name: "الجهاز العصبي", color: C.nerve },
  { id: "circulatory", name: "الجهاز الدوري", color: C.artery },
  { id: "respiratory", name: "الجهاز التنفسي", color: C.lung },
  { id: "digestive", name: "الجهاز الهضمي", color: C.colon },
  { id: "urinary", name: "الجهاز البولي", color: C.calyx },
  { id: "lymphatic", name: "الطحال والغدة الزعترية", color: "#9B59B6" },
  { id: "skin", name: "الجلد", color: "#9CC9F0" },
];

/* the brain model has 141 structures from the Allen human atlas; pupils need the big regions */
const BRAIN = [
  [/optic_chiasm/, "التصالب البصري", C.nerve],
  [/cerebell|vermis/, "المخيخ", "#4DB6AC"],
  [/medulla|olive/, "النخاع المستطيل", "#FFB74D"],
  [/pons|pontine/, "القنطرة (الجسر)", "#FF8A65"],
  [/midbrain|colliculus|red_nucleus|substantia_nigra|cerebral_peduncle|pretectal|aqueduct/, "الدماغ المتوسط", "#BCAAA4"],
  [/mammillothalamic/, "المادة البيضاء", "#F5F1EA"],
  [/hypothalam|HTH|mammillary_region/, "تحت المهاد", "#7986CB"],
  [/pineal/, "الغدة الصنوبرية", "#FFD54F"],
  [/thalam|geniculate|pulvinar|habenular|midline_nuclear|reuniens|zona_incerta|subthalamic|parafascicular|centromedian|ventral_posterior/, "المهاد", "#9575CD"],
  [/_of_hippocampus/, "الحُصين", "#4DD0E1"],
  [/amygd|central_nuclear_group|^lateral_nucleus|basolateral|basomedial|cortical_nucleus|^medial_nucleus/, "اللوزة الدماغية", "#AED581"],
  [/caudate|putamen|pallidus|accumbens|claustrum/, "العقد القاعدية", "#90A4AE"],
  [/corpus_callosum/, "الجسم الثفني", "#ECEFF1"],
  [/ventricle|central_canal/, "البطينات الدماغية", "#29B6F6"],
  [/white_matter|optic_radiation|fornix|commissure|mammillothalamic|stria/, "المادة البيضاء", "#F5F1EA"],
  [/subcallosal/, "الفص الجبهي", "#E57373"],
  [/olfactory_bulb|olfactory_tract|lateral_olfactory_gyrus/, "البصلة الشمّية", "#F48FB1"],
  [/optic_tract/, "المسار البصري", C.nerve],
  [/insul|limen/, "الفص الجزيري", "#BA68C8"],
  [/cingul|isthmus/, "التلفيف الحزامي", "#F06292"],
  [/precuneus/, "الفص الجداري", "#64B5F6"],
  [/occipital_part|lingual|cuneus|occipital/, "الفص القفوي", "#FFD54F"],
  [/temporal_part|temporal|planum|heschl|parahippocampal|perirhinal|ambiens/, "الفص الصدغي", "#81C784"],
  [/frontal|orbital|rectus|precentral|rostral_gyrus|paracentral_lobule_rostral/, "الفص الجبهي", "#E57373"],
  [/postcentral|supramarginal|angular|parietal|precuneus|paracentral_lobule_caudal/, "الفص الجداري", "#64B5F6"],
  [/./, "أجزاء داخلية أخرى", "#CFCFCF"],
];

/** Finds the Arabic name for a mesh, looking at it and then at its parents. */
export function nameFor(rules, obj, stop) {
  for (let o = obj; o && o !== stop; o = o.parent) {
    const n = (o.name || "").replace(/^Allen_/, "");
    if (!n) continue;
    for (const [re, ar, color, extra] of rules) if (re.test(n)) return Object.assign({ ar, color }, extra || {});
  }
  return null;
}

/* the journey of food: the digestive organs, with the skin, the larynx and the windpipe for orientation */
const DIGESTION = [
  [/VH_M_skin|integumentary/, "الجلد", "#9CC9F0", { system: "skin" }],
  [/tonsil/, "اللوزتان", "#E98A8A"],
  [/hyoid/, "العظم اللامي", "#EDE3CC"],
  ...RESPIRATORY.slice(0, 7),
  ...DIGESTIVE,
];

export const ANATOMY = { HEART, EYE, URINARY, RESPIRATORY, DIGESTIVE, BODY, BRAIN, DIGESTION };
export { BODY_SYSTEMS };
