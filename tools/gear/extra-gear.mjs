import {pistolSuppressorDescription, pistolSuppressorName} from "../../scripts/book-sounds.mjs";

const combat = "swade-better-combat";
const effects = "swade-better-effects";
const spec = (kind,name,weight,cost,page,properties) => ({kind,name,weight,cost,page,...properties});
const make = (kind,page,rows) => rows.map(([name,weight,cost,options]) => spec(kind,name,weight,cost,page,options));
const change = (key,value,type="add") => ({key,value,type,phase:"initial",priority:null});
const effect = (changes, more={}) => ({changes,...more});
const suppression = value => effect([change("sbe.suppress",value)]);
const sense = value => effect([change(`token.flags.${effects}.senseRule`,value,"override")]);
const night = sense({enabled:true,visionMode:"darkvision",detectionModes:{basicSight:{enabled:true}},visor:"nightVision"});
const thermal = sense({enabled:true,detectionModes:{seeHeat:{enabled:true}},visor:"thermal"});
const light = (angle,dim,bright) => effect([change("token.light",{angle,dim,bright,color:"#cde8ff",alpha:0.45},"override")]);
const condition = (entry,predicate) => ({changes:[entry],transfer:true,flags:{[effects]:{conditions:[{
  signature:JSON.stringify([entry.key,entry.type,String(entry.value),entry.phase,entry.priority]),predicate}]}}});
const rollHas = flag => ({op:"flag",source:"roll",flag});
const armorAgainst = (amount,flag) => condition(change("system.stats.toughness.armor",amount),rollHas(flag));
const apAgainst = (amount,flag) => condition(change("sbe.targetRoll.ap",amount,"subtract"),rollHas(flag));
const modSkill = (skill,value) => effect([change(`@Skill{${skill}}[system.die.modifier]`,value)],{transfer:true});
const armour = (coverage,armor,minStr="") => ({coverage,armor,minStr});
const attach = (slot,attachment,other={}) => ({slot,attachment,...other});
const scoped = attach("scope",{penalties:{long:1}},{notes:"A magnifying optic that makes distant targets easier to see."});
const bipod = attach("grip",{recoil:2,toggleable:true},{notes:"A folding two-legged rest that steadies the weapon when deployed."});
const suppressor = attach("muzzle",{flags:["suppressed"]},{notes:"Reduces the weapon’s firing noise and muzzle flash."});
const nvAttachment = (slot="accessory") => attach(slot,{toggleable:true},{effects:[night]});
const thermalAttachment = attach("accessory",{toggleable:true},{effects:[thermal]});
const flashlight = attach("underbarrel",{toggleable:true},{effects:[light(50,20,10)]});
const laser = attach("underbarrel",{toggleable:true,penalties:{short:1,medium:1},laser:{enabled:true,color:"#ff2936"}});
const nvGear = {toggle:true,effects:[night]};
const thermalGear = {toggle:true,effects:[thermal]};
const lightGear = {toggle:true,effects:[light(50,20,10)]};
const frag = (damage,shape,other={}) => ({damage,shape,range:"5/10/20",heavy:true,...other});
const smoke = (shape,duration=3) => ({damage:"",range:"5/10/20",shape,smoke:true,duration});
const useEffect = (name,changes,duration) => ({type:"effect",effectSource:[{name,type:"base",transfer:false,
  showIcon:2,system:{changes},duration:{}}],...(duration && {duration:duration[0],units:duration[1]})});
const kit = (skill,notes) => ({notes,use:{type:"request",request:{trait:skill,tn:4,penalty:0}}});
const healingGel = {notes:"Grants +2 to Healing rolls for recent Wounds or stabilization.",
  use:useEffect("Medi-Gel", [change("@Skill{Healing}[system.die.modifier]",2)], [1,"rounds"]), capacity:10};
const vigorRequest = (penalty,description) => ({trait:"Vigor",tn:4,penalty,description});
const mask = {flags:["gas-mask","sealed-breathing"],notes:"A filtering respirator that protects its wearer from airborne poisons and toxins."};
const modifiedRoundCount = 15;
const rounds = (name,notes,supply,extra={}) => ["Modified Rounds – "+name,0.5 / modifiedRoundCount,250 / modifiedRoundCount,
  {calibre:"Modified Rounds",quantity:modifiedRoundCount,bulkPer:modifiedRoundCount,
    supply:{damage:"+2",forMagazines:["*"],...supply},notes,points:"1 Resource Point",estimated:["cost","weight"],...extra}];

export const extraGear = {
  "Modern Ops": [
    ...make("attachment",66,[["Scope",1,125,scoped],["Suppressor",1,125,suppressor],
      ["Nightvision Goggles",2,250,nvAttachment()],["Infrared Nightvision Goggles",2,125,thermalAttachment]]),
    spec("attachment",pistolSuppressorName,0.5,125,undefined,attach("muzzle",{flags:["suppressed"]},{notes:pistolSuppressorDescription})),
    ...make("armor",66,[["Body Armor",8,250,armour("t",2)]]),
    ...make("gear",66,[["Ghillie Suit",3,250,{flags:["camouflage"],effects:[modSkill("stealth",1)]}],
      ["Gas Mask",2,125,mask],["Cold Weather Gear",4,125,{flags:["cold-weather-gear"]}],["Radio",2,250,{flags:["radio"]}]]),
    ...make("grenade",66,[["Smoke Grenade",1,75,smoke("large")],["Satchel Charge",4,125,frag("4d6","large",{range:"3/6/12"})],
      ["Flashbang Grenade",1,75,frag("","medium",{heavy:false,templateRequest:vigorRequest(0,"Failure: Stunned."),notes:"Failure on the Vigor check causes Stunned."})],
      ["Tear Gas Grenade",1,75,{...smoke("large",3),templateRequest:vigorRequest(-2,"Failure: Shaken."),templateTarget:{excludedFlags:"gas-mask"}}]])
  ],
  "Savage Ghost Ops": [
    ...make("armor",62,[["IOTV",32,900,{...armour("t",2),effects:[modSkill("stealth",-1)]}],
      ["Light Body Armour",4,350,armour("t",2)],["Plate Carrier",4,250,armour("t",1)],["IMTV",12,750,armour("t",1)],
      ["Boots",3,100,armour("l",1)],["Knee Pads",1,60,armour("l",1)],["Axillary Protector",2,100,armour("a",1)],
      ["Deltoid Protector",3,200,armour("a",2)],["Elbow Pads",1,60,armour("a",1)],["Gloves",0.5,60,armour("a",1)],
      ["MICH",3,350,armour("h",2)],["ECH",3,400,armour("h",2)]]),
    ...make("attachment",62,[["E-SAPI Plate",5,450,attach("lining",{stats:{armor:4}},
      {notes:"A rigid ballistic insert for compatible body armor such as an IOTV, IMTV, or plate carrier. The host determines which body locations the plate protects."})],
      ["X-SAPI Plate",6,650,attach("lining",{stats:{armor:5}},
        {notes:"A heavier ballistic insert for compatible body armor such as an IOTV, IMTV, or plate carrier. The host determines which body locations the plate protects. The plate replaces the host’s Armor rating instead of adding to it."})],
      ["Night-Vision Goggles",2,450,nvAttachment()],
      ["Scope",1,200,scoped],["Bipod",1,100,bipod],["Suppressor",1,200,suppressor]]),
    ...make("gear",53,[["Gas Mask",2,80,mask],["Flashlight",1,35,lightGear],["Binoculars",2,80],
      ["Comms Headset",0.5,150],["Compass",0.25,20],["Tactical Backpack",3,90]]),
    ...make("usable",53,[["First Aid Kit",2,75,kit("healing","A portable kit for treating injuries in the field.")],
      ["Tourniquet",0.25,20,kit("healing","A tightening strap used to help stabilize a patient who is Bleeding Out.")]])
  ],
  "Savage Ghost Ops Second Strike": [
    ...make("attachment",56,[["Adjustable Stock",0.5,100,attach("stock",{penalties:{short:1}})],
      ["Flashlight",0.25,50,flashlight],["Fore-grip",0.25,75,attach("grip",{penalties:{short:1,medium:1,long:1,extreme:1}})],
      ["Bipod",1,100,bipod],["Bipod Grip",0.5,125,bipod],
      ["Suppressor",0.5,200,attach("muzzle",{flags:["suppressed"],penalties:{short:-1,medium:-1,long:-1,extreme:-1}})],
      ["Fast Draw Holster",0.25,100,attach("grip",{flags:["fast-draw"]})],["Red Dot",0.25,100,attach("scope",{penalties:{short:1}})],
      ["Reflex/Holo Sight",0.5,150,attach("scope",{penalties:{short:1}})],["Telescopic Sight",1,200,scoped],
      ["Laser Sight",0.5,125,attach("underbarrel",{toggleable:true,penalties:{medium:1},laser:{enabled:true,color:"#ff2936"}})],
      ["IR Sight",0.5,250,attach("scope",{flags:["ir-sight"],toggleable:true},{effects:[thermal]})],
      ["Combat Sight",0.5,150,attach("scope",{penalties:{medium:1}})],
      ["Fire Control System",1,450,attach("scope",{penalties:{medium:2,long:1}})],
      ["Extended Barrel",1,200,attach("muzzle",{penalties:{long:1}})],
      ["Match Grade Barrel",0.5,220,attach("muzzle",{penalties:{short:1,medium:1,long:1,extreme:1}})],
      ["Match Trigger",0.25,150,attach("grip",{penalties:{short:1}})],["Flash Hider",0.25,100,attach("muzzle",{flags:["flash-hider"]})],
      ["Recoil Spring",0.25,150,attach("stock",{recoil:1})],["Compensator",0.25,150,attach("muzzle",{recoil:1})],
      ["Night Vision",2,400,nvAttachment()],["ENVG",2,600,nvAttachment()]]),
    ...make("armor",51,[["Body Armour + Harness",6,350,armour("t",2)],["Combat Helmet",3,300,armour("h",2)],
      ["Plate Carrier",6,450,armour("t",3)],["IOTV MK3",8,600,armour("t",5)],["Kevlar Vest",4,250,armour("t",3)],
      ["Elbow Pads",0.5,40,armour("a",1)],["Tactical Gloves",0.5,50,armour("a",1)],["Knee Pads",1,50,armour("l",1)],
      ["Tactical Boots",2,100,armour("l",1)],["Ballistic Helmet",3,350,armour("h",2)],["MICH",3,400,armour("h",2)],["ECH",3,450,armour("h",3)]]),
    ...make("shield",51,[["Held Ballistic Shield",12,500,{parry:2,cover:4}],["Mobile Ballistic Shield",25,750,{parry:2,cover:6}]]),
    ...make("gear",49,[["Binoculars",2,75],["Blood Chit",0.01,10],["Grease Pencil",0.01,2],["Survival Radio",2,180],
      ["Throat Comms",0.25,120],["CamalBak",2,75],["Compass",0.25,20],["Flashlight",1,35,lightGear],
      ["Gas mask",2,80,mask],["Multi-Tool",0.5,40],["QB Sleeve",0.1,15],["Seabag",2,40],["Para-chord",0.5,10],
      ["Poncho",1,25],["Watch",0.25,30],["Night Vision Goggles",2,450,nvGear]]),
    ...make("gear",50,[["Biometric Scanner",1,200],["Breaching Kit",9,200],["Canteen",1,20],["Carabiners",0.25,15],
      ["Ghillie Suit",3,100,{flags:["camouflage"]}],["Grapple",1,45],["GPS Nav",0.25,120],["HardTab",2,200],
      ["Hazmat Suit",4,300,{flags:["sealed-breathing","hazmat"]}],["Laser Pointer",0.25,20],["Lock Picks",0.1,45],
      ["Lock Pick Gun",0.5,60],["Mine Detector",4,150],["Range Finder",0.5,120],["Scuba Gear",35,300],
      ["Snake Cam",1,100],["SSE Kit",3,200],["Tac-Flag",1,30],["Tool Kit",5,100],
      ["Hacking Software",0,100],["Key Logger",0,80],["Wrist Radio",0.5,120]]),
    ...make("usable",49,[["Chem-Stick",0.25,10,{notes:"A disposable chemical light stick.",
      use:useEffect("Chem-Stick",light(360,4,0).changes,[1,"hours"])}],["IFAK",1,60,kit("healing","A compact first aid kit for treating battlefield injuries.")],
      ["MRE",1,15,{notes:"One field ration."}],["Zip Ties",0.1,10,{notes:"A single restraint tie."}],
      ["Tourniquet",0.25,20,kit("healing","A tightening strap used to help stabilize a patient who is Bleeding Out.")]]),
    ...make("weapon",57,[["Combat Knife",1,50,{melee:true,damage:"Str+d4"}],["Entrenching Tool",2,50,{melee:true,damage:"Str+d4"}]]),
    ...make("grenade",58,[["Fragmentation Grenade",1,75,frag("3d6","medium")],["Smoke Grenade",1,75,smoke("large")],
      ["Flashbang",1,75,frag("","medium",{heavy:false,templateRequest:vigorRequest(0,"Failure: Stunned."),notes:"Vigor failure causes Stunned."})]])
  ],
  "Titan Effect": [
    ...make("armor",43,[["Armored Stealth Suit",15,1000,{...armour("tal",3,"d6"),effects:[modSkill("stealth",1)]}],
      ["Ballistic Helmet",3,250,armour("h",4,"d4")],["Body Armor",5,500,armour("t",4,"d6")],
      ["Cloaking Suit",5,750,{...armour("htal",0,"d4"),effects:[modSkill("stealth",4)],flags:["cloaked"]}],
      ["Concealable Body Armor",4,500,armour("t",3,"d6")],["Stealth Suit",5,500,{...armour("tal",2,"d4"),effects:[modSkill("stealth",2)]}],
      ["Tactical Body Armor",17,1000,armour("t",5,"d8")],["Wing Suit",8,750,armour("tal",2,"d4")]]),
    ...make("attachment",52,[["Bipod",0.5,250,bipod],["Disassemblable Frame",0,500,attach("stock",{flags:["disassemblable"]},{
      key:"attachment:Disassemble", notes:"An upgrade for assault and sniper rifles. The rifle breaks down into four or five pieces that fit inside a suitcase. Assembly or disassembly takes three rounds."})],
      ["Flashlight",0.25,250,flashlight],["Foregrip",0.25,250,attach("grip",{recoil:1})],["Laser Sight",0.5,250,laser],
      ["Reflex Sight",0.5,250,attach("scope",{penalties:{short:1,medium:1}})],
      ["Magnifier Upgrade",0.5,250,attach("scope",{penalties:{short:1,medium:1,long:1}})],
      ["Scope",1,250,scoped],["Multivision Scope",1,1000,attach("scope",{toggleable:true},{effects:[night]})],
      ["Night-Vision Scope",1,500,attach("scope",{toggleable:true},{effects:[night]})],
      ["Thermal Scope",1,500,attach("scope",{toggleable:true},{effects:[thermal]})],
      ["Smartfire Scope",1,750,attach("scope",{flags:["smartfire"]},{notes:"Grants +3 to Shooting at Medium Range or farther while Aiming and firing in semi-automatic mode. It cannot be combined with another scope."})],
      ["Suppressor",0.5,250,suppressor],["Night-Vision Goggles",2,250,nvAttachment()],
      ["Thermal Goggles",2,250,thermalAttachment]]),
    ...make("gear",40,[["Audio/video Bug",0,125],["Climbing Gear",5,250,{flags:["climbing-gear"]}],["Concealable Holster",0,125],
      ["Concealed Lock Picks",0,125],["Encrypted Smartphone",0,0],["Detection Upgrade",0,250],["Hacking Upgrade",0,250],
      ["Gas Mask",2,250,mask],["GPS Tracker",0,125],["Laser Microphone",1,250],["Multi-Tool",1,125],
      ["Night-Vision Goggles",2,250,nvGear],["Restraints",0,125],["Scuba Gear",35,250],["Smart Binoculars",1,125],
      ["Subvocal Commlink",0,0],["Tactical Sling",0,62.5],["Tactical Webbing",1,250],["Thermal Goggles",2,250,thermalGear]]),
    ...make("gear",41,["Demolition","Disguise","Infiltration","Forgery","Repair","Survival","Tech"].map(n=>[n+" Kit",2,250])),
    ...make("usable",41,[["First Aid Kit",2,250,kit("healing","A medical kit for treating wounds in the field.")],
      ["Advanced First Aid Kit",2,500,{notes:"Advanced field instruments grant +1 to the Healing roll.",
        use:{type:"request",request:{trait:"healing",tn:4,penalty:1}}}]]),
    ...make("weapon",45,[["Combat Knife",1,62.5,{melee:true,damage:"Str+d4",minStr:"d4"}],
      ["Expandable Baton",1,62.5,{melee:true,damage:"Str+d4",minStr:"d4"}],["Folding Knife",1,62.5,{melee:true,damage:"Str+d4",minStr:"d4"}],
      ["Karambit",1,62.5,{melee:true,damage:"Str+d4",minStr:"d4",notes:"Disarm modifier −4."}],
      ["Kubotan",0,62.5,{melee:true,damage:"Str+1",minStr:"d4",flags:["concealable"]}],
      ["NRS-2 Knife",1,250,{melee:true,mixed:true,damage:"Str+d4",range:"3/6/12",shots:1,noAP:true,minStr:"d4",extraActions:{
        fire:{name:"Fire",type:"trait",override:"Shooting",resourcesUsed:1,dice:1,modifier:""},
        shotDamage:{name:"Shot Damage",type:"damage",override:"2d6x",resourcesUsed:0}}}],
      ["Compound Bow",3,250,{range:"15/30/60",damage:"2d6+1",shots:1,minStr:"d6",singleReload:true,ammoKeys:["ammo:Arrow"]}],
      ["Hand Crossbow",2,250,{range:"10/20/40",damage:"2d6",ap:2,shots:1,minStr:"d4",singleReload:true,ammoKeys:["ammo:Bolt"]}],
      ["Khukri Knife",1,125,{melee:true,mixed:true,range:"3/6/12",damage:"Str+d4",ap:1,thrown:true}],
      ["Throwing Blades",0.25,62.5,{thrown:true,range:"3/6/12",damage:"Str+d4"}]]),
    ...make("grenade",49,[["HE Grenade",1,62.5,frag("3d6","medium")],["Smoke Grenade",1,62.5,smoke("large")],
      ["Flashbang Grenade",1,62.5,frag("","medium",{heavy:false,templateRequest:vigorRequest(0,"Failure: Stunned. Apply −2 if the attack raised."),notes:"Vigor check or Stunned. At −2 if the attack got a raise."})],
      ["Incendiary Grenade",1,62.5,frag("3d6","medium",{ap:100,damageFlags:["fire","incendiary"],notes:"Check ignition on a 4–6."})],
      ["Sleeping Gas Grenade",1,62.5,frag("","medium",{duration:3,heavy:false,templateRequest:vigorRequest(-2,"Failure: unconscious for 2d6 hours."),templateTarget:{excludedFlags:"gas-mask,sealed-breathing"},notes:"Unprotected targets roll Vigor at −2 or fall unconscious for 2d6 hours."})],
      ["Breaching Charge",1,125,frag("2d6","small",{range:"",notes:"Add 1d6 against doors."})],
      ["C-4 Explosive",1,250,frag("4d6","medium",{range:""})],["Demolition Charge",5,500,frag("4d8","large",{range:""})],
      ["Micro Explosive",1,62.5,frag("2d8","small",{range:"",heavy:false,flags:["concealable"]})]]),
    ...make("ammo",50,[["Arrow",1/12,250/12,{quantity:12}],["Bolt",1/12,250/12,{quantity:12}]])
  ],
  "Sci-Fi Gear Toolkit": [
    ...make("armor",6,[["Light Infantry Armor",8,300,armour("t",2)],["Medium Infantry Armor",12,600,armour("tal",4)],
      ["Laser Absorbing Armor",2,200,{...armour("t",1),flags:["laser-absorbing"],effects:[armorAgainst(5,"laser")],notes:"Against lasers, use Armor +6."}],
      ["Spacesuit",10,300,{...armour("htal",1),flags:["sealed","sealed-breathing"]}],
      ["Armored Spacesuit",12,500,{...armour("htal",3),flags:["sealed","sealed-breathing"]}]]),
    ...make("shield",6,[["Portable Energy Shield",2,1000,{coverage:"htal",flags:["energy-shield"],notes:"Its protection depends on the shield’s rating."}]]),
    ...make("attachment",8,[["Vibro Upgrade",0,150,attach("grip",{flags:["vibro"]},{notes:"Adds +2 damage when active. Choose the host's damage formula with that modifier."})]]),
    ...make("gear",10,[["Binoculars",4,250],["Credit Stick",0,10],["Headset Communicator",2,50],
      ["Language Translator",3,200],["Language Chip",0,50],["Locator",0.5,100],["Map In A Box",1,300],["Map Chip",0,50],
      ["Motion Tracker",3,400,{flags:["motion-tracker"]}],["Basic Psionic Shield",2,2000,{flags:["psionic-shield"]}],
      ["Advanced Psionic Shield",4,6000,{flags:["psionic-shield","advanced-psionic-shield"]}]]),
    ...make("usable",9,[["Adhesive Patch",1,20,{notes:"Temporarily seal a breach in a spacesuit. Clear the suit-breach effect after applying."}]])
  ],
  "SciFi Companion": [
    ...make("armor",17,[["Energy Skin",1,400,{...armour("htal",0),flags:["energy-skin"],effects:[modSkill("stealth",-2),armorAgainst(8,"laser"),apAgainst(2,"laser")]}],
      ["Body Armor",4,200,{...armour("t",4),effects:[apAgainst(4,"ballistic")]}],
      ["Combat Armor",12,800,{...armour("htal",6),effects:[apAgainst(4,"ballistic")]}],
      ["Combat Armor Vest",5,300,{...armour("t",6),effects:[apAgainst(4,"ballistic")]}],
      ["Combat Armor Helmet",2,100,{...armour("h",6),effects:[apAgainst(4,"ballistic")]}],
      ["Glide Suit",4,500,armour("tal",1)],
      ["Smart Suit",4,800,{...armour("tal",2),effects:[modSkill("stealth",1)],flags:["climate-controlled"]}],
      ["Spacesuit",20,2000,{...armour("htal",0),flags:["sealed","sealed-breathing"]}],
      ["Combat Spacesuit",26,2500,{...armour("htal",4),flags:["sealed","sealed-breathing"],effects:[apAgainst(4,"ballistic")],notes:"Negates up to 4 AP from ballistic attacks."}]]),
    ...make("attachment",18,[["Integral Laser Stabilizer",0,0,attach("grip",{recoil:2})],
      ["Chain / Vibro Blade",2,500,attach("grip",{flags:["vibro"]},{notes:"Powered profile adds 1d6 damage and 2 AP. Power pack is required for the upgrade."})],
      ["Energy Weapon Conversion",1,500,attach("grip",{flags:["energy-weapon"]},{notes:"Powered conversion raises the damage die one size, adds 4 AP, and makes the weapon Heavy."})],
      ["Molecular Blade",0,500,attach("grip",{flags:["molecular-blade"]},{notes:"Adds 2 damage and AP equal to half the weapon’s damage die."})],
      ["Power Weapon Conversion",1,500,attach("grip",{flags:["power-weapon"]},{notes:"Powered damage gains 1d6 and the raise die becomes d10."})],
      ["Stun Charge Conversion",1,500,attach("grip",{flags:["stun-charge"]},{notes:"Charged strikes can temporarily incapacitate the target. The target rolls Vigor to resist the stun."})]]),
    ...make("attachment",16,[["Scope",1,300,scoped],["Night-Vision Scope",1,900,attach("scope",{toggleable:true},{effects:[night]})],
      ["Helmet Night-Vision Optics",1,450,nvAttachment()],["Weapon Gimbal",4,300,attach("grip",{flags:["weapon-gimbal"]})]]),
    ...make("shield",17,[["Small Polymer Shield",2,200,{parry:1,cover:2}],["Medium Polymer Shield",4,300,{parry:2,cover:2}],["Large Polymer Shield",6,400,{parry:2,cover:4}]]),
    ...make("charge",18,[["Kinetic Power Pack",1,50,{capacity:1,supply:{expendable:false},notes:"Self-recharging power pack. A natural 1 can burn it out when configured on a weapon."}]]),
    ...make("weapon",18,[
      ["Chain / Vibro Sword",6,800,{melee:true,damage:"Str+d8",minStr:"d6",installed:["attachment:Chain / Vibro Blade"],
        power:{behaviors:[{type:"damage",mode:"add",value:"1d6x"},{type:"ap",value:2}]},
        notes:"A sword with a powered vibrating edge and an integral Kinetic Power Pack."}],
      ["Energy Sword",5,800,{melee:true,damage:"Str+d8",installed:["attachment:Energy Weapon Conversion"],
        power:{required:true,behaviors:[{type:"damage",mode:"step",value:1},{type:"ap",value:4},{type:"heavy",value:true}]},
        notes:"The energy blade requires its Kinetic Power Pack to attack or deal damage."}],
      ["Molecular Sword",4,800,{melee:true,damage:"Str+d8+2",ap:4,minStr:"d6",installed:["attachment:Molecular Blade"],
        notes:"The molecular edge adds 2 damage and AP 4. It requires no power pack."}],
      ["Power Sword",5,800,{melee:true,damage:"Str+d8",minStr:"d6",installed:["attachment:Power Weapon Conversion"],
        power:{behaviors:[{type:"damage",mode:"add",value:"1d6x"},{type:"damage",mode:"raise",value:10}]},
        notes:"The powered damage and raise die fall back to those of a normal sword after burnout."}],
      ["Stun Baton",3,600,{melee:true,damage:"Str+d4",installed:["attachment:Stun Charge Conversion"],
        power:{behaviors:[{type:"macro",uuid:STUN_CHARGE_MACRO}]},
        notes:"A target damaged by a charged strike must roll Vigor or be knocked Prone and temporarily Incapacitated."}]
    ]),
    ...make("gear",14,[["3D Printer",10,2000],["Belt Commlink",0.25,100],["Cyber Deck",2,500],
      ["Medi-Scanner",2,1000,{notes:"Add +2 to Healing when scanning a patient."}],["Mine Detector",4,100],
      ["Mineral Detector",4,100],["Language Translator",0.25,250],["Rebreather",2,250,{flags:["rebreather","sealed-breathing"]}],
      ["Energy Sheet",1,250],["Energy Tent",8,1500],["Beacon",2,250],["Exoskeleton",25,1200],
      ["Camouflage Suit",3,400,{flags:["camouflage"]}],["Water Purification Filter",1,50],["Psionic Shield",1,800,{flags:["psionic-shield"]}],
      ["Wall Walker System",3,500],["Portable Surface Scanner",2,500]]),
    ...make("usable",15,[["Medi-Gel",0.375,20,healingGel],["Nutri-Bar",0.25,5,{notes:"One meal."}],
      ["Adhesive Patch",0.1,20,{notes:"Seal a suit breach before depressurization."}]]),
    ...make("grenade",20,[["EMP Grenade",0.25,50,frag("3d6","medium",{heavy:false,ap:100,
      damageFlags:["emp","nonlethal"],templateTarget:{requiredFlags:"construct;electronics;power-armor"},
      notes:"Electronic targets may shut down. Apply the appropriate disablement after resolution."})],
      ["Fragmentation Grenade",0.25,50,frag("3d6","large")],["Smoke Grenade",0.25,50,smoke("large")],
      ["Energy-Screening Smoke Grenade",0.25,100,{...smoke("large"),notes:"Halve energy damage when the shot crosses the smoke."}],
      ["Thermal Grenade",0.25,50,frag("3d10","small",{damageFlags:["fire","incendiary"],notes:"Only sealed armor protects. Check ignition separately."})]])
  ],
  "Agents of Oblivion": [
    ...make("gear",51,[["Binoculars",2,80],["Audio Bug",0,50],["Video Bug",0,80],["Miniature Camera",1,100],
      ["Professional Camera",10,500],["Comlink",0,100],["Flashlight",1,35,lightGear],["Gas Mask",2,80,mask],
      ["Geiger Counter",1,150],["Handcuffs",1,25],["Laptop",3,500],["Oblivion Cell Phone",0.5,250],["Oblivion Watch",0.25,250],["Metal Detector",2,150],["Micro Recorder",0.1,50],
      ["Night-Vision Goggles",2,400,nvGear]]),
    ...make("armor",51,[["Kevlar Vest",8,400,armour("t",2)],["The Suit",3,250,armour("tal",1)]]),
    ...make("attachment",58,[["Bipod",1,100,bipod],["Night-Vision Goggles",2,400,nvAttachment()],["Scope",1,250,scoped],
      ["Silencer",0.5,200,suppressor],["Laser Sight",0.5,150,laser],["Breakdown Upgrade",0,200,attach("stock",{flags:["disassemblable"]})]]),
    ...make("ammo",60,[
      rounds("Acid","The target takes follow-up acid damage next round at one die size lower.",{flags:["acid"],damageNote:"Apply lingering acid damage next round, one base die size smaller."}),
      rounds("Blackout","The target takes −1 on vision-based checks on its next action.",{flags:["blackout"],damageNote:"Apply −1 to vision-based rolls for the target's next action."}),
      rounds("Electrified","A hit calls for Vigor or −2 Parry until the target's next action.",{flags:["electricity"],damageNote:"Vigor or −2 Parry until the next action."}),
      rounds("Flaming","A hit can ignite the target.",{flags:["fire","incendiary"],damageNote:"Check ignition on 1 on a d6."}),
      rounds("Heatseekers","+1 to hit heat-producing targets. Reduce the base damage die one size.",{flags:["heat-seeking"],damageDieSteps:-1,attackNote:"Against a target with a heat signature, add +1. Reduce the base damage die one size."}),
      rounds("Ice","Half range. The target rolls Vigor −2 or suffers a level of cold Fatigue.",{flags:["cold"],rangeScale:0.5,attackNote:"Use half the weapon's range.",damageNote:"Vigor −2 or one level of cold Fatigue."}),
      rounds("Lasers","AP +4. Reduce the base damage die one size.",{flags:["laser"],ap:4,damageDieSteps:-1,damageNote:"Reduce the base damage die one size."}),
      rounds("Nemesis","Choose the creature type when requisitioning.",{flags:["nemesis"],damageNote:"Apply the target creature's configured weakness."}),
      rounds("Rubber","Use nonlethal damage adjudication.",{flags:["nonlethal"]}),
      rounds("Runic","Counts as magical against immunity to mundane attacks.",{flags:["magical","runic"]}),
      rounds("Sonic","Adds +2 damage underwater.",{flags:["sonic"],damageNote:"Add +2 damage when used underwater."})
    ]),
    ...make("usable",73,[["Personal Shield Generator",0.5,500,{notes:"A one-use protective field.",use:useEffect("Personal Shield",[
      change("system.stats.toughness.armor",2)],[5,"rounds"])}],
      ["Stimulant Injector",0.25,250,{notes:"An emergency stimulant delivered by a single-use injector."}],
      ["Rocket Fuel",0.25,250,{notes:"Borrowed speed for five rounds.",use:useEffect("Rocket Fuel",[change("system.pace.ground",2)],[5,"rounds"])}],
      ["Universal Translator",0.5,350,{notes:"One-use translation device."}]]),
    ...make("usable",81,[["Stimpack",0.25,250,{notes:"Restores one Wound to the user.",
      use:{type:"macro",macroUuid:"Compendium.swade-modern-arms.book-gear-macros.Macro.bcGearStimpack01"}}],
      ["Super-Soldier Injection",0.25,500,{notes:"Temporarily grants a Combat Edge through warrior’s gift."}]]),
    ...make("usable",78,[["Medbots",0.5,750,kit("healing","Medical nanites repair tissue or treat disease and poisoning.")],
      ["Microbubble",0.5,500,{notes:"Creates a temporary pocket of breathable air."}]]),
    ...make("gear",76,[["Force Wall Generator",2,500,{flags:["barrier-generator"]}],["E-Suit",4,500,{flags:["environment-suit","sealed-breathing"]}],
      ["Harmonic Detector/Suppressor",1,250,{flags:["arcane-sensor"]}],["Illusionary Field Device",1,500,{flags:["illusion-generator"]}]])
  ]
};



import {STUN_CHARGE_MACRO} from "../../../swade-better-combat/scripts/stun-charge-rules.mjs";

