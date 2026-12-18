import {createRoot} from "react-dom/client";
import Planner from "./planner";
const root=createRoot(document.getElementById("root"));
const f=window.firebase;
function screen(message=""){
 root.render(<main className="signin"><img src="/favicon.svg" width="58"/><h1>Ember</h1><p>{message}</p><button className="btn accent" onClick={()=>f.auth().signInWithPopup(new f.auth.GoogleAuthProvider()).catch(e=>screen(e.code))}>Continue with Google</button></main>)
}
async function start(){
 const config=await (await fetch('/__/firebase/init.json')).json();
 f.initializeApp(config);
 f.auth().onAuthStateChanged(user=>{
 if(!user)return screen();
 root.render(<main className="signin">Loading Ember…</main>);
 f.firestore().collection('users').doc(user.uid).collection('entries').limit(1).get({source:'server'}).then(()=>{
 if(f.auth().currentUser?.uid===user.uid)root.render(<Planner key={user.uid} owner={user.uid}/>)
 }).catch(e=>root.render(<main className="signin"><p>{e.code==='permission-denied'?'Choose the Google account authorised for Ember.':'Could not connect to Firestore.'}</p><button className="btn" onClick={()=>f.auth().signOut()}>Switch account</button><button className="btn" onClick={()=>location.reload()}>Retry</button></main>))
 })
}
start().catch(()=>root.render(<main className="signin">Check Firebase Hosting configuration and reload.</main>))
