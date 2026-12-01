// Fetch conecta React con Express mediante HTTP y respuestas JSON.
const BASE=import.meta.env.VITE_API_URL||"/api/v1";
export async function request(path,{token,...options}={}){
 const headers={...(options.body?{"Content-Type":"application/json"}:{}),...(token?{Authorization:"Bearer "+token}:{}),...options.headers};
 let res;try{res=await fetch(BASE+path,{...options,headers})}catch{throw new Error("No se pudo conectar con el servidor.")}
 const data=await res.json().catch(()=>null);if(!res.ok)throw new Error(data?.error||"Error HTTP "+res.status);return data;
}
export const productsApi={
 detail:async id=>(await request('/products/'+encodeURIComponent(id))).data,
 related:async id=>(await request('/products/'+encodeURIComponent(id)+'/related')).data,
 all:async({q="",category="",sort=""}={})=>{const params=new URLSearchParams({page:"1",limit:"100",q,category,sort});const first=await request("/products?"+params);const products=[...first.data];for(let page=2;page<=first.meta.totalPages;page++){params.set("page",String(page));const result=await request("/products?"+params);products.push(...result.data)}return products;},categories:()=>request("/categories"),
 create:async(item,token)=>{const result=await request("/products",{method:"POST",body:JSON.stringify(item),token});return result.data||result;},
 update:async(id,item,token)=>{const result=await request("/products/"+id,{method:"PUT",body:JSON.stringify(item),token});return result.data||result;},
 remove:(id,token)=>request("/products/"+id,{method:"DELETE",token})
};
export const authApi={
 login:(email,password)=>request("/auth/login",{method:"POST",body:JSON.stringify({email,password})}),
 register:(name,email,password)=>request("/auth/register",{method:"POST",body:JSON.stringify({name,email,password})}),
 me:token=>request("/auth/me",{token}),
 updateProfile:(data,token)=>request("/auth/profile",{method:"PUT",body:JSON.stringify(data),token})
};
export const ordersApi={create:(items,token)=>request("/orders",{method:"POST",body:JSON.stringify({items}),token}),all:token=>request("/orders",{token}),details:(id,token)=>request("/orders/"+id,{token})};

export const favoritesApi={all:token=>request("/favorites",{token}),add:(id,token)=>request("/favorites/"+id,{method:"POST",token}),remove:(id,token)=>request("/favorites/"+id,{method:"DELETE",token})};

// Servicios del dashboard: solo HTTP; las reglas de negocio están en Express.
export const categoriesApi={all:()=>request("/categories"),create:(name,token)=>request("/categories",{method:"POST",token,body:JSON.stringify({name})}),update:(id,name,token)=>request("/categories/"+id,{method:"PUT",token,body:JSON.stringify({name})}),remove:(id,token)=>request("/categories/"+id,{method:"DELETE",token})};
export const statsApi={summary:token=>request("/stats",{token})};
