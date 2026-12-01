const authService=require('../services/authService');
const {error}=require('../services/errors');
// AuthN: verifica identidad en cada petición. AuthZ: controla permisos por rol.
async function verifyToken(req,res,next){try{const match=/^Bearer\s+(\S+)$/i.exec(req.headers.authorization||'');if(!match)throw error(401,'Iniciá sesión');req.user=await authService.authenticate(match[1]);next();}catch(e){next(e);}}
function requireAdmin(req,res,next){if(req.user?.role!=='admin')return next(error(403,'Acceso reservado al administrador'));next();}
module.exports={verifyToken,requireAdmin};
