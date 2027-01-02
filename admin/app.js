import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut, sendPasswordResetEmail, setPersistence, inMemoryPersistence } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import { getFirestore, collection, getDocs, addDoc, updateDoc, deleteDoc, doc, serverTimestamp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";
import { getStorage, ref as storageRef, uploadBytes, getDownloadURL } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-storage.js";
const app=initializeApp(window.MADHAV_FIREBASE_CONFIG),auth=getAuth(app),db=getFirestore(app),storage=getStorage(app),OWNER_UID=window.MADHAV_OWNER_UID,$=s=>document.querySelector(s);
const loginView=$("#loginView"),adminView=$("#adminView"),loginForm=$("#loginForm"),loginButton=$("#loginButton"),loginMessage=$("#loginMessage"),setupStatus=$("#setupStatus"),tableWrap=$("#tableWrap"),editor=$("#editor");
let activeSection="products", verifiedUid=null, verificationPromise=null;
const sections={
 products:{title:"Products",desc:"Manage the existing homepage product catalogue and new items.",add:"Add product",fields:[["name","Product name","text",true],["cat","Category (Pens / Pencils / Notebooks / Stationery)","text",true],["price","Price (₹)","number",true],["pack","Pack / product details","text",false],["image","Product image URL","url",false],["active","Visible on storefront","checkbox",false],["sortOrder","Display order","number",false]]},
 books:{title:"Books",desc:"Manage the Books portal collection. Edit details, disable visibility, or delete books.",add:"Add book",fields:[["name","Book name","text",true],["cat","Book type (Textbook / Guide / Language / Story)","text",true],["author","Publisher / class / details","text",false],["price","Price (₹)","number",true],["coverUrl","Book cover image URL","url",false],["q","Cover search keywords","text",false],["active","Visible in Books portal","checkbox",false],["sortOrder","Display order","number",false]]},
 categories:{title:"Categories",desc:"Organize products into catalog categories.",add:"Add category",fields:[["name","Category name","text",true],["slug","URL slug","text",true],["sortOrder","Display order","number",false],["active","Active","checkbox",false]]},
 portals:{title:"Portals",desc:"Manage homepage portal links.",add:"Add portal",fields:[["title","Portal title","text",true],["href","Destination URL","text",true],["description","Description","textarea",false],["active","Active","checkbox",false],["sortOrder","Display order","number",false]]},
 coupons:{title:"Coupons",desc:"Create and maintain discount codes.",add:"Add coupon",fields:[["code","Coupon code","text",true],["discountType","Discount type (percent/fixed)","text",true],["discountValue","Discount value","number",true],["active","Active","checkbox",false]]},
 reviews:{title:"Reviews",desc:"Review customer feedback and approval status.",add:"Add review",fields:[["customerName","Customer name","text",true],["rating","Rating (1–5)","number",true],["reviewText","Review","textarea",false],["approved","Approved","checkbox",false]]}
};
const safe=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function message(t,error=false){loginMessage.textContent=t;loginMessage.className="message"+(error?" error":"");}
function notify(t,error=false){const el=$("#globalMessage");el.textContent=t;el.hidden=false;el.className="notice"+(error?" notice-error":"");}
function ownerAllowed(user){return !!user&&user.uid===OWNER_UID;}
function showLogin(){loginView.hidden=false;loginView.style.display="grid";adminView.hidden=true;adminView.style.display="none";verifiedUid=null;}
async function showDashboard(user){
 if(!ownerAllowed(user)){await signOut(auth);showLogin();setupStatus.textContent="Access denied. This Gmail is not the authorized Madhav Book owner.";setupStatus.className="notice notice-error";return;}
 loginView.hidden=true;loginView.style.display="none";
 adminView.hidden=false;adminView.style.display="block";
 $("#ownerEmail").textContent=user.email||"Authorized owner";
 verifiedUid=user.uid;
 setupStatus.textContent="Owner verified. Dashboard is opening.";
 try{await loadSection(activeSection);notify("Dashboard ready.");}
 catch(e){notify("Dashboard opened, but data could not load: "+e.message,true);}
}
async function handleAuthUser(user){
 if(!user){showLogin();setupStatus.textContent="Sign in with the owner Gmail and password to continue.";setupStatus.className="notice";return;}
 if(verifiedUid===user.uid&&adminView.hidden===false)return;
 if(verificationPromise)return verificationPromise;
 verificationPromise=showDashboard(user).finally(()=>{verificationPromise=null;});
 return verificationPromise;
}
(async function initializeOwnerLogin(){
 try{
  await setPersistence(auth,inMemoryPersistence);
  await signOut(auth).catch(()=>{});
  showLogin();
  onAuthStateChanged(auth,user=>{handleAuthUser(user).catch(e=>{console.error("Madhav admin auth state error:",e);showLogin();message("Dashboard error: "+(e.message||"Unknown error"),true);});});
 }catch(e){console.error("Madhav admin initialization error:",e);showLogin();setupStatus.textContent="Secure login could not start: "+e.message;setupStatus.className="notice notice-error";}
})();
document.querySelector("#togglePassword").addEventListener("click",()=>{const field=$("#password"),button=$("#togglePassword"),visible=field.type==="password";field.type=visible?"text":"password";button.setAttribute("aria-pressed",String(visible));button.setAttribute("aria-label",visible?"Hide password":"Show password");button.innerHTML=visible?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 3 18 18M10.6 10.6a2 2 0 0 0 2.8 2.8"/><path d="M9.9 5.2A10.8 10.8 0 0 1 12 5c6.4 0 10 7 10 7a16 16 0 0 1-3.1 3.8M6.2 6.2C3.5 8 2 12 2 12s3.6 7 10 7a10 10 0 0 0 4-.8"/></svg>':'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>';});
loginForm.addEventListener("submit",async e=>{e.preventDefault();loginButton.disabled=true;message("Checking owner credentials…");try{const result=await signInWithEmailAndPassword(auth,$("#email").value.trim(),$("#password").value);if(!ownerAllowed(result.user)){await signOut(auth);throw new Error("This Gmail is not the authorized Madhav Book owner.");}await handleAuthUser(result.user);}catch(err){console.error("Madhav owner sign-in error:",err);message(err.code?err.code+": "+err.message:(err.message||"Sign-in failed."),true);}finally{loginButton.disabled=false;}});
$("#resetButton").addEventListener("click",async()=>{const email=$("#email").value.trim();if(!email){message("Enter your owner Gmail first.");return;}try{await sendPasswordResetEmail(auth,email);message("Password reset email sent if this address is registered.");}catch(e){message(e.message,true);}});
$("#signOutButton").addEventListener("click",()=>signOut(auth));
document.querySelectorAll(".tab").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll(".tab").forEach(x=>x.classList.toggle("active",x===b));loadSection(b.dataset.section);}));
$("#addButton").addEventListener("click",()=>openEditor());
async function loadSection(section){activeSection=section;const meta=sections[section];$("#sectionTitle").textContent=section==="orders"?"Orders":meta.title;$("#sectionDescription").textContent=section==="orders"?"View incoming customer orders and update their status.":meta.desc;$("#addButton").hidden=section==="orders";if(meta)$("#addButton").textContent=meta.add;editor.hidden=true;tableWrap.innerHTML='<div class="empty">Loading…</div>';try{let snap=await getDocs(collection(db,section));if((section==="products"||section==="books")&&snap.empty){const defaults=section==="products"?(window.MADHAV_DEFAULT_PRODUCTS||[]):(window.MADHAV_DEFAULT_BOOKS||[]);if(defaults.length){for(let i=0;i<defaults.length;i++){await addDoc(collection(db,section),{...defaults[i],active:true,sortOrder:i,createdAt:serverTimestamp()});}snap=await getDocs(collection(db,section));}}const rows=snap.docs.map(d=>({id:d.id,...d.data()}));rows.sort((a,b)=>(Number(a.sortOrder??9999)-Number(b.sortOrder??9999)));section==="orders"?renderOrders(rows):renderRecords(rows,meta);}catch(e){tableWrap.innerHTML='<div class="empty error-text">Could not load data: '+safe(e.message)+'</div>';}}
function renderRecords(rows,meta){if(!rows.length){tableWrap.innerHTML='<div class="empty">No records yet. Use “'+safe(meta.add)+'” to create the first one.</div>';return;}tableWrap.innerHTML='<table><thead><tr><th>Name / title</th><th>Details</th><th>Status</th><th>Actions</th></tr></thead><tbody>'+rows.map(r=>{const name=r.name||r.title||r.code||r.customerName||"Untitled",detail=(activeSection==="products"||activeSection==="books")?"₹"+safe(r.price??0)+" · "+safe(r.cat||"Uncategorised")+(r.pack?" · "+safe(r.pack):r.author?" · "+safe(r.author):""):(activeSection==="categories"?safe(r.slug||""):activeSection==="coupons"?safe(r.discountType||"")+" · "+safe(r.discountValue??""):activeSection==="reviews"?"Rating: "+safe(r.rating??"—"):safe(r.href||r.description||"")),status=(r.active===false||r.approved===false)?"Disabled / pending":"Enabled / approved";return '<tr><td><strong>'+safe(name)+'</strong><small>'+safe(r.id)+'</small></td><td>'+detail+'</td><td>'+status+'</td><td><button class="row-btn" data-edit="'+safe(r.id)+'">Edit</button>'+(Object.prototype.hasOwnProperty.call(r,"active")?'<button class="row-btn toggle" data-toggle="'+safe(r.id)+'" data-active="'+String(r.active!==false)+'">'+(r.active===false?"Enable":"Disable")+'</button>':"")+'<button class="row-btn danger" data-delete="'+safe(r.id)+'">Delete</button></td></tr>';}).join("")+'</tbody></table>';tableWrap.querySelectorAll("[data-edit]").forEach(b=>b.addEventListener("click",()=>openEditor(rows.find(r=>r.id===b.dataset.edit))));tableWrap.querySelectorAll("[data-delete]").forEach(b=>b.addEventListener("click",()=>removeRecord(b.dataset.delete)));tableWrap.querySelectorAll("[data-toggle]").forEach(b=>b.addEventListener("click",()=>toggleRecord(b.dataset.toggle,b.dataset.active==="true")));}
function printOrderInvoice(order){
 const popup=window.open("","_blank","width=900,height=760");
 if(!popup){notify("Please allow pop-ups to print the invoice.",true);return;}
 const esc=v=>safe(v??"—");
 const money=v=>"₹"+(Number(v)||0).toLocaleString("en-IN",{minimumFractionDigits:2,maximumFractionDigits:2});
 const raw=order.items??order.cartItems??order.products??[];
 const items=Array.isArray(raw)?raw:(raw&&typeof raw==="object"?Object.entries(raw).map(([name,value])=>typeof value==="object"?{name,...value}:{name,quantity:value}):[]);
 const rows=items.map((item,index)=>{
  const name=item.name||item.productName||item.title||item.product||("Item "+(index+1));
  const qty=Number(item.quantity??item.qty??item.count??1)||1;
  const price=Number(item.price??item.unitPrice??item.rate??0)||0;
  const line=Number(item.lineTotal??item.subtotal??item.amount??(price*qty))||0;
  return "<tr><td>"+esc(name)+"</td><td class='num'>"+qty+"</td><td class='num'>"+money(price)+"</td><td class='num'>"+money(line)+"</td></tr>";
 }).join("");
 const date=order.createdAt?.toDate?.()?.toLocaleString("en-IN")||order.createdAt||"—";
 const address=[order.address,order.village,order.district,order.state,order.pinCode||order.pincode].filter(Boolean).join(", ");
 const customer=order.customerName||order.name||"—",phone=order.phone||order.mobile||order.mobileNumber||"—";
 const subtotal=Number(order.subtotal??order.total??order.amount??0)||0,shipping=Number(order.shippingCharge??order.deliveryCharge??0)||0,discount=Number(order.discount??0)||0,total=Number(order.total??(subtotal+shipping-discount))||0;
 const invoiceNo=order.orderNumber||order.id;
 popup.document.open();
 popup.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Invoice ${esc(invoiceNo)}</title><style>
 *{box-sizing:border-box}body{margin:0;padding:32px;background:#f3f0e8;color:#26352c;font:13px Arial,sans-serif}.sheet{max-width:800px;margin:auto;padding:42px;background:#fff;border:1px solid #e6dfd1;box-shadow:0 12px 35px #24362912}.top{display:flex;justify-content:space-between;gap:20px;border-bottom:3px solid #294b39;padding-bottom:22px}.brand{font:700 27px Georgia,serif;color:#294b39}.muted{color:#788176;line-height:1.6}.tag{font-size:11px;letter-spacing:2px;color:#a16d3c;font-weight:bold}.meta{text-align:right}.meta h1{font:700 30px Georgia,serif;margin:4px 0 8px}.blocks{display:grid;grid-template-columns:1fr 1fr;gap:24px;margin:28px 0}.blocks h3{font-size:10px;letter-spacing:1.5px;color:#9a744c;margin:0 0 9px}.blocks p{margin:4px 0;line-height:1.55}table{width:100%;border-collapse:collapse;margin-top:18px}th{background:#294b39;color:#fff;text-align:left;padding:12px 10px;font-size:10px;letter-spacing:.7px}td{padding:12px 10px;border-bottom:1px solid #e9e5dc}tbody tr:nth-child(even){background:#faf8f2}.num{text-align:right;white-space:nowrap}.totals{width:min(320px,100%);margin:20px 0 0 auto}.totals div{display:flex;justify-content:space-between;padding:7px 0;border-bottom:1px solid #eee9df}.totals .grand{font-size:18px;font-weight:bold;color:#294b39;border-top:2px solid #294b39;margin-top:5px;padding-top:12px}.foot{border-top:1px solid #e9e5dc;margin-top:34px;padding-top:18px;text-align:center;color:#7b8178;line-height:1.7}.actions{display:flex;justify-content:center;gap:10px;margin:24px auto}.actions button{padding:12px 22px;border:0;border-radius:6px;background:#294b39;color:white;font-weight:bold;cursor:pointer}.actions .close{background:#eee9df;color:#344337}@media print{body{padding:0;background:#fff}.sheet{max-width:none;border:0;box-shadow:none;padding:15mm}.actions{display:none}@page{size:A4;margin:0}}
 </style></head><body><main class="sheet"><header class="top"><div><div class="brand">MADHAV BOOK DIPO</div><div class="muted">Books & Stationery · Haldi, Ballia</div><div class="muted">Customer Invoice / Order Receipt</div></div><div class="meta"><div class="tag">INVOICE</div><h1>${esc(invoiceNo)}</h1><div class="muted">Date: ${esc(date)}</div><div class="muted">Status: ${esc(order.status||"pending").toUpperCase()}</div></div></header><section class="blocks"><div><h3>BILL TO</h3><p><b>${esc(customer)}</b></p><p>Mobile: ${esc(phone)}</p><p>${esc(address||"Address not provided")}</p></div><div><h3>ORDER INFORMATION</h3><p>Order ID: ${esc(order.id)}</p><p>Payment: ${esc(order.paymentMethod||order.paymentStatus||"As recorded")}</p><p>Thank you for shopping with us.</p></div></section><table><thead><tr><th>ITEM DESCRIPTION</th><th class="num">QTY</th><th class="num">UNIT PRICE</th><th class="num">AMOUNT</th></tr></thead><tbody>${rows||"<tr><td colspan='4'>Item-wise details are not available in this order record.</td></tr>"}</tbody></table><section class="totals"><div><span>Subtotal</span><b>${money(subtotal)}</b></div>${shipping?'<div><span>Delivery</span><b>'+money(shipping)+'</b></div>':""}${discount?'<div><span>Discount</span><b>−'+money(discount)+'</b></div>':""}<div class="grand"><span>Grand Total</span><b>${money(total)}</b></div></section><footer class="foot"><b>Thank you for choosing Madhav Book Dipo!</b><br>For order assistance, contact the store on WhatsApp: 70801 14548<br><small>This is a computer-generated invoice.</small></footer></main><div class="actions"><button onclick="window.print()">Print Invoice</button><button class="close" onclick="window.close()">Close</button></div><script>window.addEventListener("load",()=>setTimeout(()=>window.print(),350));<\/script></body></html>`);
 popup.document.close();
}
function renderOrders(rows){if(!rows.length){tableWrap.innerHTML='<div class="empty">No orders have been saved to Firestore yet. Existing WhatsApp orders are not automatically imported.</div>';return;}tableWrap.innerHTML='<table><thead><tr><th>Order</th><th>Customer</th><th>Total</th><th>Status</th><th>Update</th><th>Invoice</th></tr></thead><tbody>'+rows.map(r=>'<tr><td><strong>'+safe(r.orderNumber||r.id)+'</strong><small>'+safe(r.createdAt?.toDate?.()?.toLocaleString?.()||"")+'</small></td><td>'+safe(r.customerName||"—")+'<small>'+safe(r.phone||r.mobile||"")+'</small></td><td>₹'+safe(r.total??0)+'</td><td>'+safe(r.status||"pending")+'</td><td><select data-status="'+safe(r.id)+'"><option>pending</option><option>confirmed</option><option>packed</option><option>shipped</option><option>delivered</option><option>cancelled</option></select><button class="row-btn" data-save-status="'+safe(r.id)+'">Save</button></td><td><button class="row-btn" data-print-order="'+safe(r.id)+'">Print invoice</button></td></tr>').join("")+'</tbody></table>';rows.forEach(r=>{const s=tableWrap.querySelector('[data-status="'+r.id+'"]');if(s)s.value=r.status||"pending";});tableWrap.querySelectorAll("[data-print-order]").forEach(b=>b.addEventListener("click",()=>{const order=rows.find(r=>r.id===b.dataset.printOrder);if(order)printOrderInvoice(order);}));tableWrap.querySelectorAll("[data-save-status]").forEach(b=>b.addEventListener("click",async()=>{try{const id=b.dataset.saveStatus;await updateDoc(doc(db,"orders",id),{status:tableWrap.querySelector('[data-status="'+id+'"]').value,updatedAt:serverTimestamp()});notify("Order status updated.");}catch(e){notify(e.message,true);}}));}
function openEditor(record={}){
 const meta=sections[activeSection];
 editor.hidden=false;
 editor.innerHTML='<form id="recordForm" class="record-form"><div class="form-grid">'+meta.fields.map(([key,label,type,required])=>{
  const value=record[key];
  if(type==="checkbox")return '<label class="check-field"><input name="'+key+'" type="checkbox" '+(value===undefined?(key==="active"?"checked":""):(value?"checked":""))+'> '+label+'</label>';
  if(type==="textarea")return '<label class="wide">'+label+'<textarea name="'+key+'" rows="3">'+safe(value||"")+'</textarea></label>';
  if(key==="image"||key==="coverUrl")return '<label class="wide">'+label+'<input name="'+key+'" type="url" value="'+safe(value??"")+'" '+(required?"required":"")+' placeholder="Upload image below or paste a direct image URL"><span class="upload-caption">OR UPLOAD FROM YOUR DEVICE</span><input class="image-file-input" type="file" accept="image/*" data-upload-for="'+key+'"><small class="upload-status" data-upload-status="'+key+'" role="status">Choose an image (JPG, PNG, WEBP · up to 5 MB).</small><img class="upload-preview" data-upload-preview="'+key+'" src="'+safe(value??"")+'" alt="Image preview" '+(value?'':'hidden')+'></label>';
  return '<label>'+label+'<input name="'+key+'" type="'+type+'" value="'+safe(value??"")+'" '+(required?"required":"")+' '+(type==="number"?'step="0.01" min="0"':"")+'></label>';
 }).join("")+'</div><div class="editor-actions"><button type="button" class="secondary small" id="cancelEdit">Cancel</button><button class="primary small" type="submit">Save changes</button></div></form>';
 $("#cancelEdit").addEventListener("click",()=>editor.hidden=true);
 editor.querySelectorAll("[data-upload-for]").forEach(fileInput=>fileInput.addEventListener("change",async()=>{
  const key=fileInput.dataset.uploadFor,file=fileInput.files?.[0];
  if(!file)return;
  const status=editor.querySelector('[data-upload-status="'+key+'"]');
  const urlInput=$("#recordForm").elements[key];
  const preview=editor.querySelector('[data-upload-preview="'+key+'"]');
  if(!file.type.startsWith("image/")){status.textContent="Please choose an image file.";return;}
  if(file.size>5*1024*1024){status.textContent="Image is larger than 5 MB. Choose a smaller image.";return;}
  const user=auth.currentUser;
  if(!user||!ownerAllowed(user)){status.textContent="Owner login verification is missing. Sign in again.";return;}
  fileInput.disabled=true;status.textContent="Uploading image securely…";
  try{
   const cleanName=file.name.toLowerCase().replace(/[^a-z0-9._-]+/g,"-").slice(-90)||"image";
   const path="catalog/"+user.uid+"/"+activeSection+"-"+Date.now()+"-"+cleanName;
   const target=storageRef(storage,path);
   await uploadBytes(target,file,{contentType:file.type,cacheControl:"public,max-age=31536000"});
   const downloadUrl=await getDownloadURL(target);
   urlInput.value=downloadUrl;
   preview.src=downloadUrl;preview.hidden=false;
   status.textContent="Upload complete. Public image URL added — now click Save changes.";
  }catch(err){
   console.error("Madhav image upload failed:",err);
   status.textContent="Upload failed: "+(err.code||err.message||"Check Firebase Storage setup and rules.");
  }finally{fileInput.disabled=false;}
 }));
 $("#recordForm").addEventListener("submit",async e=>{
  e.preventDefault();const data={};
  for(const [key,label,type] of meta.fields){const el=e.currentTarget.elements[key];data[key]=type==="checkbox"?el.checked:type==="number"?Number(el.value):el.value.trim();}
  data.updatedAt=serverTimestamp();
  try{
   if(record.id)await updateDoc(doc(db,activeSection,record.id),data);
   else{data.createdAt=serverTimestamp();if((activeSection==="products"||activeSection==="books")&&(!data.sortOrder||data.sortOrder<1)){const existing=await getDocs(collection(db,activeSection));data.sortOrder=existing.docs.reduce((m,d)=>Math.max(m,Number(d.data().sortOrder)||0),-1)+1;}await addDoc(collection(db,activeSection),data);}
   editor.hidden=true;notify("Saved successfully.");loadSection(activeSection);
  }catch(err){notify("Save failed: "+err.message,true);}
 });
}
async function toggleRecord(id,isActive){try{await updateDoc(doc(db,activeSection,id),{active:!isActive,updatedAt:serverTimestamp()});notify(isActive?"Item disabled from storefront.":"Item enabled on storefront.");loadSection(activeSection);}catch(e){notify("Status update failed: "+e.message,true);}}
async function removeRecord(id){if(!confirm("Delete this record permanently?"))return;try{await deleteDoc(doc(db,activeSection,id));notify("Record deleted.");loadSection(activeSection);}catch(e){notify(e.message,true);}}
