import React, { useEffect, useMemo, useState } from "react";
import { Alert, FlatList, Image, Platform, SafeAreaView, ScrollView, Share, StatusBar, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import * as ImagePicker from "expo-image-picker";
import * as SQLite from "expo-sqlite";

const C = { forest:"#173D2E", green:"#285A43", gold:"#D9A62E", cream:"#F2EBDD", paper:"#FFF9EA", ink:"#26352D", muted:"#738174", line:"#D9D2C3" };
const dbPromise = SQLite.openDatabaseAsync("fieldguard.db");

const SEED = [
  {common_name:"Kochia", scientific_name:"Bassia scoparia", category:"Weed", family:"Amaranthaceae", lifecycle:"Summer annual", habitat:"Disturbed ground, roadsides, field margins and cropland.", identification:"Young plants are often branched from the base. Leaves are alternate, narrow to lance-shaped, and may have hairy margins. Mature plants can become rounded and tumble when dry.", notes:"Confirm identification before selecting a management approach."},
  {common_name:"Lambsquarters", scientific_name:"Chenopodium album", category:"Weed", family:"Amaranthaceae", lifecycle:"Summer annual", habitat:"Gardens, cultivated fields, waste areas and nutrient-rich soils.", identification:"Leaves are variable in shape and often have a pale, mealy coating on young growth. Lower leaves may be broad and toothed; upper leaves are narrower.", notes:"Distinguish from similar goosefoot species using multiple plant characteristics."},
  {common_name:"Cheatgrass", scientific_name:"Bromus tectorum", category:"Weed", family:"Poaceae", lifecycle:"Winter annual", habitat:"Rangelands, roadsides, disturbed sites and dry grasslands.", identification:"Fine-textured annual grass with drooping seed heads and awned florets. Plants often dry early and can form continuous fine fuel.", notes:"Record site conditions and growth stage when scouting."},
  {common_name:"Musk thistle", scientific_name:"Carduus nutans", category:"Weed", family:"Asteraceae", lifecycle:"Biennial", habitat:"Pastures, rangelands, roadsides and disturbed areas.", identification:"Spiny leaves, winged stems and large solitary flower heads that commonly nod downward at maturity.", notes:"Check local and state noxious-weed status."},
  {common_name:"Quackgrass", scientific_name:"Elymus repens", category:"Weed", family:"Poaceae", lifecycle:"Perennial", habitat:"Cropland, gardens, field edges and moist disturbed ground.", identification:"Perennial grass spreading by long, pale rhizomes. Auricles clasp the stem; seed heads are narrow spikes.", notes:"Rhizomes are an important identification feature."},
  {common_name:"Dandelion", scientific_name:"Taraxacum officinale", category:"Plant", family:"Asteraceae", lifecycle:"Perennial", habitat:"Lawns, pastures, roadsides and disturbed sites.", identification:"Basal rosette of deeply lobed leaves, hollow flowering stalks and yellow flower heads.", notes:"Leaves and flower stalks arise from a crown; avoid relying on one feature alone."}
];

const TABS = ["Identify","Field Library","Management","Field Records","Application Log","Settings"];

export default function App() {
  const [tab,setTab] = useState("Identify");
  const [ready,setReady] = useState(false);
  const [species,setSpecies] = useState([]);
  const [query,setQuery] = useState("");
  const [category,setCategory] = useState("All");
  const [selected,setSelected] = useState(null);
  const [photo,setPhoto] = useState(null);
  const [observations,setObservations] = useState([]);
  const [fields,setFields] = useState([]);
  const [fieldName,setFieldName] = useState("");
  const [feedbackType,setFeedbackType] = useState("Bug report");
  const [feedbackText,setFeedbackText] = useState("");

  useEffect(() => { initialize(); }, []);

  async function initialize() {
    try {
      const db = await dbPromise;
      await db.execAsync(`
        PRAGMA journal_mode = WAL;
        CREATE TABLE IF NOT EXISTS species (id INTEGER PRIMARY KEY AUTOINCREMENT, common_name TEXT NOT NULL, scientific_name TEXT, category TEXT, family TEXT, lifecycle TEXT, habitat TEXT, identification TEXT, notes TEXT);
        CREATE TABLE IF NOT EXISTS observations (id INTEGER PRIMARY KEY AUTOINCREMENT, species_name TEXT, field_name TEXT, observed_at TEXT, notes TEXT, photo_uri TEXT);
        CREATE TABLE IF NOT EXISTS fields (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL UNIQUE, notes TEXT);
      `);
      const count = await db.getFirstAsync("SELECT COUNT(*) AS n FROM species");
      if (!count?.n) {
        for (const s of SEED) await db.runAsync(
          "INSERT INTO species (common_name,scientific_name,category,family,lifecycle,habitat,identification,notes) VALUES (?,?,?,?,?,?,?,?)",
          [s.common_name,s.scientific_name,s.category,s.family,s.lifecycle,s.habitat,s.identification,s.notes]
        );
      }
      await refresh();
      setReady(true);
    } catch(e) { Alert.alert("Database error", String(e)); }
  }
  async function refresh() {
    const db = await dbPromise;
    setSpecies(await db.getAllAsync("SELECT * FROM species ORDER BY common_name"));
    setObservations(await db.getAllAsync("SELECT * FROM observations ORDER BY id DESC"));
    setFields(await db.getAllAsync("SELECT * FROM fields ORDER BY name"));
  }
  const filtered = useMemo(() => species.filter(s => {
    const q=query.toLowerCase();
    return (!q || [s.common_name,s.scientific_name,s.family,s.identification].some(v => (v||"").toLowerCase().includes(q))) && (category==="All" || s.category===category);
  }),[species,query,category]);

  async function capture() {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) { Alert.alert("Camera permission needed","Allow camera access to photograph a field observation."); return; }
    const result = await ImagePicker.launchCameraAsync({ quality:0.75 });
    if (!result.canceled) { setPhoto(result.assets[0].uri); Alert.alert("Photo captured","The photo is ready to attach to a field observation. Camera capture documents the specimen; automated species classification is not yet enabled."); }
  }
  async function addObservation() {
    const db=await dbPromise;
    await db.runAsync("INSERT INTO observations (species_name,field_name,observed_at,notes,photo_uri) VALUES (?,?,?,?,?)",
      [selected?.common_name || "Unidentified observation", fields[0]?.name || "Unassigned field", new Date().toISOString(), "Created in FieldGuard.", photo]);
    setPhoto(null); setSelected(null); await refresh(); setTab("Field Records");
    Alert.alert("Saved","Observation saved on this device.");
  }
  async function addField() {
    if (!fieldName.trim()) return;
    try { const db=await dbPromise; await db.runAsync("INSERT INTO fields (name) VALUES (?)",[fieldName.trim()]); setFieldName(""); await refresh(); }
    catch(e) { Alert.alert("Could not add field","That field may already exist."); }
  }
  async function shareBetaFeedback() {
    if (!feedbackText.trim()) {
      Alert.alert("Add feedback first", "Describe the issue or suggestion before sharing.");
      return;
    }
    const report = [
      "FieldGuard IPM beta feedback",
      `App version: ${require("./app.json").expo.version}`,
      `Platform: ${Platform.OS} ${Platform.Version}`,
      `Type: ${feedbackType}`,
      "",
      feedbackText.trim(),
      "",
      "No field records, photos, or other app data are attached automatically."
    ].join("\n");
    try {
      await Share.share({ title: "FieldGuard beta feedback", message: report });
    } catch (e) {
      Alert.alert("Could not open sharing", "Please try again or send your feedback through the beta coordinator.");
    }
  }

  const Header = () => <View style={styles.header}><Text style={styles.brand}>🌿 FieldGuard IPM</Text><Text style={styles.subbrand}>OFFLINE EDITION · NO API KEY REQUIRED</Text></View>;
  const Notice = () => <View style={styles.notice}><Text style={styles.noticeText}>⚠ Verify current product labels, EPA registration, state requirements, and licensing before any pesticide use. This app supports scouting and recordkeeping; it does not replace official label directions.</Text></View>;
  const Button = ({label,onPress,active=false}) => <TouchableOpacity onPress={onPress} style={[styles.button,active&&styles.buttonActive]}><Text style={[styles.buttonText,active&&styles.buttonTextActive]}>{label}</Text></TouchableOpacity>;

  function renderIdentify() {
    return <ScrollView contentContainerStyle={styles.content}>
      <Notice/>
      <View style={styles.searchRow}><TextInput value={query} onChangeText={setQuery} placeholder="Search weed, plant, insect, or disease..." placeholderTextColor="#8B9189" style={styles.search}/><TouchableOpacity style={styles.searchBtn} onPress={()=>setTab("Field Library")}><Text style={styles.searchBtnText}>Search</Text></TouchableOpacity></View>
      <View style={styles.chips}>{["All","Weed","Insect","Disease","Plant"].map(c=><Button key={c} label={c} active={category===c} onPress={()=>setCategory(c)}/>)}</View>
      <Button label="📷 Photograph a specimen" onPress={capture}/>
      {photo && <Image source={{uri:photo}} style={styles.preview}/>}
      <Text style={styles.sectionTitle}>Quick identification library</Text>
      {filtered.slice(0,5).map(s=><SpeciesCard key={s.id} item={s} onPress={()=>setSelected(s)}/>)}
      <Text style={styles.footer}>LOCAL DATABASE · {species.length} STARTER ENTRIES</Text>
      {selected && <SpeciesDetail item={selected} onClose={()=>setSelected(null)} onRecord={addObservation}/>}
    </ScrollView>;
  }
  function SpeciesCard({item,onPress}) { return <TouchableOpacity style={styles.speciesCard} onPress={onPress}><View style={{flex:1}}><Text style={styles.speciesName}>{item.common_name}</Text><Text style={styles.scientific}>{item.scientific_name}</Text><Text style={styles.small}>{item.category} · {item.lifecycle||"Lifecycle not listed"}</Text></View><Text style={styles.chevron}>›</Text></TouchableOpacity>; }
  function SpeciesDetail({item,onClose,onRecord}) { return <View style={styles.detail}><View style={styles.detailTop}><Text style={styles.sectionTitle}>{item.common_name}</Text><Button label="Close" onPress={onClose}/></View><Text style={styles.scientific}>{item.scientific_name}</Text>{[["Family",item.family],["Life cycle",item.lifecycle],["Habitat",item.habitat],["Identification",item.identification],["Notes",item.notes]].map(([k,v])=><View key={k} style={styles.detailRow}><Text style={styles.detailLabel}>{k}</Text><Text style={styles.body}>{v||"Not yet entered."}</Text></View>)}<Button label="Add to field records" onPress={onRecord}/></View>; }

  function renderLibrary() {
    return <ScrollView contentContainerStyle={styles.content}><Text style={styles.pageTitle}>Field Library</Text><Text style={styles.body}>Browse the offline starter library. Search by common name, scientific name, family, or identification characteristics.</Text><TextInput value={query} onChangeText={setQuery} placeholder="Search library..." style={styles.searchFull}/><View style={styles.chips}>{["All","Weed","Insect","Disease","Plant"].map(c=><Button key={c} label={c} active={category===c} onPress={()=>setCategory(c)}/>)}</View>{filtered.map(s=><SpeciesCard key={s.id} item={s} onPress={()=>setSelected(s)}/ >)}{selected&&<SpeciesDetail item={selected} onClose={()=>setSelected(null)} onRecord={addObservation}/>}</ScrollView>;
  }
  function renderManagement() { return <ScrollView contentContainerStyle={styles.content}><Text style={styles.pageTitle}>Integrated Pest Management</Text><Notice/><Text style={styles.sectionTitle}>Scouting workflow</Text>{["Identify the organism using multiple characteristics.","Record the location, extent, and growth stage.","Consider prevention, cultural, mechanical, and biological approaches.","If a pesticide is considered, consult the current product label and applicable state requirements.","Document the decision and follow-up monitoring."].map((x,i)=><View style={styles.workflow} key={i}><Text style={styles.workflowNum}>{i+1}</Text><Text style={styles.body}>{x}</Text></View>)}<Text style={styles.sectionTitle}>Management notes</Text><Text style={styles.body}>This starter version provides general IPM workflow guidance. It does not generate pesticide rates, tank mixes, or product recommendations. Product-specific decisions must be based on current official labels and qualified local guidance.</Text></ScrollView>; }
  function renderRecords() { return <ScrollView contentContainerStyle={styles.content}><Text style={styles.pageTitle}>Field Records</Text><Button label="📷 Capture field observation" onPress={capture}/>{photo&&<Image source={{uri:photo}} style={styles.preview}/>}<Button label="Save observation" onPress={addObservation}/>{observations.length===0?<Text style={styles.empty}>No observations recorded yet.</Text>:observations.map(o=><View key={o.id} style={styles.record}><Text style={styles.speciesName}>{o.species_name}</Text><Text style={styles.small}>{o.field_name} · {new Date(o.observed_at).toLocaleString()}</Text>{o.photo_uri&&<Image source={{uri:o.photo_uri}} style={styles.recordImage}/>}<Text style={styles.body}>{o.notes}</Text></View>)}</ScrollView>; }
  function renderLog() { return <ScrollView contentContainerStyle={styles.content}><Text style={styles.pageTitle}>Application Log</Text><Notice/><Text style={styles.body}>Maintain a record of activities performed by appropriately authorized personnel. This starter build provides the recordkeeping structure; a full application-entry form and export are planned next.</Text><Text style={styles.sectionTitle}>Fields</Text><View style={styles.searchRow}><TextInput value={fieldName} onChangeText={setFieldName} placeholder="New field name" style={styles.search}/><TouchableOpacity style={styles.searchBtn} onPress={addField}><Text style={styles.searchBtnText}>Add</Text></TouchableOpacity></View>{fields.map(f=><View key={f.id} style={styles.record}><Text style={styles.speciesName}>{f.name}</Text></View>)}<Text style={styles.sectionTitle}>Recorded observations</Text><Text style={styles.body}>{observations.length} local observation(s)</Text></ScrollView>; }
  function renderSettings() { return <ScrollView contentContainerStyle={styles.content}><Text style={styles.pageTitle}>Settings</Text><View style={styles.betaBadge}><Text style={styles.betaBadgeText}>BETA TEST · v{require("./app.json").expo.version}</Text></View><Text style={styles.sectionTitle}>Send beta feedback</Text><Text style={styles.body}>Tell us what happened or what would make FieldGuard more useful. The share sheet lets you choose how to send it to the beta coordinator.</Text><Text style={styles.detailLabel}>Feedback type</Text><View style={styles.chips}>{["Bug report","Suggestion","Content correction"].map(t=><Button key={t} label={t} active={feedbackType===t} onPress={()=>setFeedbackType(t)}/>)}</View><TextInput value={feedbackText} onChangeText={setFeedbackText} multiline textAlignVertical="top" placeholder="What did you expect, and what happened? Include steps to reproduce bugs." style={styles.feedbackInput}/><Button label="Share beta feedback" onPress={shareBetaFeedback}/><Text style={styles.small}>The report includes app version and platform only. It does not attach your fields, records, or photos. Review the message before sending.</Text><Text style={styles.sectionTitle}>Application profile</Text><Text style={styles.body}>Coverage target: Utah and surrounding western states.</Text><Text style={styles.body}>Intended users: Farmers, ranchers, and agricultural professionals.</Text><Text style={styles.body}>Storage: Local SQLite database on this device.</Text><Text style={styles.sectionTitle}>Offline and privacy</Text><Text style={styles.body}>Core search and recordkeeping are designed to work without an internet connection. This starter version does not transmit records to a server.</Text><Text style={styles.sectionTitle}>Important limitation</Text><Text style={styles.body}>Camera capture is implemented for documentation. Automated camera identification requires adding and validating an on-device machine-learning model and a regionally appropriate image dataset. Until then, confirm identifications manually using the library and trusted local references.</Text></ScrollView>; }

  if (!ready) return <SafeAreaView style={styles.safe}><StatusBar barStyle="light-content" backgroundColor={C.forest}/><Header/><Text style={styles.loading}>Preparing offline database…</Text></SafeAreaView>;
  return <SafeAreaView style={styles.safe}><StatusBar barStyle="light-content" backgroundColor={C.forest}/><Header/>
    <View style={styles.tabs}>{TABS.map(t=><TouchableOpacity key={t} onPress={()=>{setTab(t);setSelected(null);}} style={[styles.tab,tab===t&&styles.tabOn]}><Text style={[styles.tabText,tab===t&&styles.tabTextOn]}>{t}</Text></TouchableOpacity>)}</View>
    <View style={{flex:1}}>{tab==="Identify"?renderIdentify():tab==="Field Library"?renderLibrary():tab==="Management"?renderManagement():tab==="Field Records"?renderRecords():tab==="Application Log"?renderLog():renderSettings()}</View>
  </SafeAreaView>;
}

const styles=StyleSheet.create({
 safe:{flex:1,backgroundColor:C.cream}, header:{backgroundColor:C.forest,paddingHorizontal:20,paddingTop:16,paddingBottom:15},brand:{color:"#FFF9EA",fontSize:27,fontWeight:"800",fontFamily:"serif"},subbrand:{color:"#DCCB9D",fontSize:11,letterSpacing:3,marginTop:5},tabs:{flexDirection:"row",backgroundColor:C.green,flexWrap:"wrap"},tab:{paddingVertical:13,paddingHorizontal:10,borderBottomWidth:4,borderBottomColor:"transparent"},tabOn:{borderBottomColor:C.gold},tabText:{color:"#D5DDCF",fontWeight:"700",fontSize:12},tabTextOn:{color:"#FFD05B"},content:{padding:16,paddingBottom:35},notice:{backgroundColor:"#FFF5D9",borderWidth:1,borderColor:"#E7D6A2",padding:14,marginBottom:14},noticeText:{color:"#675B32",fontSize:13,lineHeight:20},searchRow:{flexDirection:"row",marginBottom:10},search:{flex:1,backgroundColor:"#FFF",padding:13,fontSize:15,borderWidth:1,borderColor:C.line},searchFull:{backgroundColor:"#FFF",padding:14,borderWidth:1,borderColor:C.line,marginVertical:12},searchBtn:{backgroundColor:C.forest,paddingHorizontal:18,justifyContent:"center"},searchBtnText:{color:"#FFF",fontWeight:"800"},chips:{flexDirection:"row",flexWrap:"wrap",gap:6,marginBottom:12},button:{backgroundColor:"#E4E8DF",paddingVertical:10,paddingHorizontal:13,alignSelf:"flex-start",marginBottom:9,borderWidth:1,borderColor:"#D5DCCF"},buttonActive:{backgroundColor:C.green,borderColor:C.green},buttonText:{color:C.green,fontWeight:"700"},buttonTextActive:{color:"#FFF"},sectionTitle:{fontSize:19,fontWeight:"800",color:C.green,marginTop:14,marginBottom:10},pageTitle:{fontSize:25,fontWeight:"800",color:C.forest,marginBottom:10},body:{fontSize:15,lineHeight:23,color:C.ink,marginBottom:10},speciesCard:{backgroundColor:"#FFFCF4",borderWidth:1,borderColor:C.line,padding:14,marginBottom:8,flexDirection:"row",alignItems:"center"},speciesName:{fontSize:17,fontWeight:"800",color:C.green},scientific:{fontSize:13,fontStyle:"italic",color:C.muted,marginTop:2},small:{fontSize:12,color:C.muted,marginTop:5},chevron:{fontSize:27,color:C.gold,paddingLeft:10},footer:{textAlign:"center",color:C.muted,letterSpacing:2,marginTop:25,fontSize:11},detail:{backgroundColor:C.paper,borderWidth:1,borderColor:C.gold,padding:14,marginTop:12},detailTop:{flexDirection:"row",justifyContent:"space-between",alignItems:"center"},detailRow:{marginBottom:10},detailLabel:{fontWeight:"800",color:C.green,marginBottom:3},record:{backgroundColor:C.paper,padding:13,borderWidth:1,borderColor:C.line,marginBottom:9},empty:{textAlign:"center",color:C.muted,marginTop:40,fontSize:17},preview:{width:"100%",height:220,resizeMode:"cover",marginVertical:10},recordImage:{width:"100%",height:180,marginTop:10},workflow:{flexDirection:"row",alignItems:"flex-start",gap:12,marginVertical:8},workflowNum:{backgroundColor:C.green,color:"#FFF",overflow:"hidden",borderRadius:18,width:30,height:30,textAlign:"center",textAlignVertical:"center",fontWeight:"800",paddingTop:5},loading:{padding:25,color:C.green,fontSize:16},betaBadge:{alignSelf:"flex-start",backgroundColor:C.gold,paddingVertical:7,paddingHorizontal:11,marginVertical:4},betaBadgeText:{color:C.forest,fontWeight:"900",fontSize:12,letterSpacing:1},feedbackInput:{minHeight:120,backgroundColor:"#FFF",borderWidth:1,borderColor:C.line,padding:12,fontSize:15,lineHeight:21,marginBottom:12}
});
