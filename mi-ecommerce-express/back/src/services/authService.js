const bcrypt=require('bcrypt');
const jwt=require('jsonwebtoken');
const {pbkdf2Sync,timingSafeEqual}=require('node:crypto');
const userModel=require('../models/userModel');
const {error}=require('./errors');
const secret=()=>{const s=process.env.JWT_SECRET;if(!s||s.length<32)throw error(503,'Autenticación sin configurar');return s;};
const safe=u=>({id:u.id,name:u.name,email:u.email,role:u.role==='admin'?'admin':'consumer',avatar_url:u.avatar_url||null});
// Compatibilidad con usuarios de la versión anterior: migración a bcrypt al iniciar sesión.
async function verifyPassword(password,hash){
 if(typeof hash!=='string')return false;
 if(hash.startsWith('$2'))return bcrypt.compare(password,hash);
 const [salt,digest]=hash.split(':');if(!salt||!digest)return false;
 const expected=Buffer.from(digest,'hex'),actual=pbkdf2Sync(password,salt,150000,32,'sha256');
 return expected.length===actual.length&&timingSafeEqual(expected,actual);
}
async function register({name,email,password}={}){
 if(typeof name!=='string'||name.trim().length<2||typeof email!=='string'||!/^\S+@\S+\.\S+$/.test(email)||typeof password!=='string'||password.length<8||Buffer.byteLength(password)>72)throw error(400,'Verificá nombre, correo y contraseña (8 a 72 bytes)');
 email=email.trim().toLowerCase();if(await userModel.findByEmail(email))throw error(409,'Correo registrado');
 return safe(await userModel.create(name.trim().slice(0,120),email,await bcrypt.hash(password,12)));
}
async function login({email,password}={}){
 if(typeof email!=='string'||typeof password!=='string'||Buffer.byteLength(password)>128)throw error(400,'Credenciales inválidas');
 const u=await userModel.findByEmail(email.trim().toLowerCase());
 if(!u||!await verifyPassword(password,u.password_hash))throw error(401,'Correo o contraseña incorrectos');
 if(!u.password_hash.startsWith('$2')&&Buffer.byteLength(password)<=72)await userModel.updateHash(u.id,await bcrypt.hash(password,12));
 return {user:safe(u),token:jwt.sign({sub:String(u.id)},secret(),{algorithm:'HS256',expiresIn:'24h'})};
}
async function authenticate(token){const key=secret();let claims;try{claims=jwt.verify(token,key,{algorithms:['HS256']});}catch{throw error(401,'Token inválido o vencido');}const id=Number(claims.sub);if(!Number.isSafeInteger(id)||id<1)throw error(401,'Token inválido');const u=await userModel.findById(id);if(!u)throw error(401,'Usuario no encontrado');return safe(u);}
async function updateProfile(id,{name,avatar_url}={}){name=String(name||'').trim();const avatar=String(avatar_url||'').trim();if(name.length<2||name.length>100||avatar&&(avatar.length>500||!/^https:\/\//.test(avatar)))throw error(400,'Perfil inválido');return safe(await userModel.update(id,name,avatar||null));}
module.exports={register,login,authenticate,updateProfile};
