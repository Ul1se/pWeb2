import { sql } from "../../../bd/database.js";
// Modelo: único responsable de consultar los productos para el listado.
export const findAll=()=>sql`SELECT p.id,p.name,p.description,p.price,p.stock,p.category_id,p.image,p.emoji,p.featured,c.name AS category FROM products p LEFT JOIN categories c ON c.id=p.category_id ORDER BY p.id`;
export const findById=async id=>(await sql`SELECT p.*,c.name AS category FROM products p LEFT JOIN categories c ON c.id=p.category_id WHERE p.id=${id}`)[0];
