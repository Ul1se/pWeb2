const error=(status,message)=>Object.assign(new Error(message),{status});
const idOf=value=>{const id=Number(value);if(!Number.isSafeInteger(id)||id<1)throw error(400,'ID inválido');return id;};
module.exports={error,idOf};
