// Validation du sous-ensemble JSON Schema que ce serveur publie.
export function validInput(value, schema) {
 const type=value===null?'null':Array.isArray(value)?'array':typeof value;
 const allowed=Array.isArray(schema.type)?schema.type:[schema.type];
 if(!allowed.includes(type)&&!(allowed.includes('integer')&&Number.isSafeInteger(value)))return false;
 if(schema.enum&&!schema.enum.includes(value))return false;
 if(type==='string')return value.length>=(schema.minLength??0)&&value.length<=(schema.maxLength??Infinity);
 if(type==='number')return Number.isFinite(value)&&value>=(schema.minimum??-Infinity)&&value<=(schema.maximum??Infinity);
 if(type==='array')return value.length<=(schema.maxItems??Infinity)&&(!schema.items||value.every(item=>validInput(item,schema.items)));
 if(type!=='object')return true;
 const properties=schema.properties??{};
 return (schema.required??[]).every(k=>Object.hasOwn(value,k))&&Object.entries(value).every(([key,v])=>
  Object.hasOwn(properties,key)?validInput(v,properties[key]):schema.additionalProperties!==false);
}
