import {z} from "zod";
export const actionSchemaClient=z.array(z.strictObject({id:z.uuid(),answer:z.string().max(8000),marked:z.boolean()})).max(500);
