// Express 4: deriva los errores de promesas al middleware de errores.
module.exports=fn=>(req,res,next)=>Promise.resolve().then(()=>fn(req,res,next)).catch(next);
