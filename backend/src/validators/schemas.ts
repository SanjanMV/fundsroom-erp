import {z} from 'zod';
export const loginSchema=z.object({email:z.string().email(),password:z.string().min(6)});
export const registerSchema=z.object({name:z.string().trim().min(2).max(80),email:z.string().email(),password:z.string().min(8).max(100)});
export const registerSchemaWithRole=z.object({name:z.string().trim().min(2).max(80),email:z.string().email(),password:z.string().min(8).max(100),requestedRole:z.enum(['ADMIN','SALES','WAREHOUSE','ACCOUNTS'])});
export const customerSchema=z.object({name:z.string().min(1),mobile:z.string().regex(/^\+?[0-9]{10,15}$/),email:z.string().email().optional().or(z.literal('')),businessName:z.string().optional(),gstNumber:z.string().optional(),customerType:z.enum(['RETAIL','WHOLESALE','DISTRIBUTOR']),address:z.string().optional(),status:z.enum(['LEAD','ACTIVE','INACTIVE']).default('LEAD'),followUpDate:z.string().datetime().optional(),notes:z.string().optional()});
export const productSchema=z.object({name:z.string().min(1),sku:z.string().min(1),category:z.string().min(1),unitPrice:z.coerce.number().min(0),currentStock:z.coerce.number().int().min(0),minimumStock:z.coerce.number().int().min(0),location:z.string().min(1)});
export const movementSchema=z.object({quantity:z.coerce.number().int().positive(),type:z.enum(['IN','OUT']),reason:z.string().min(1)});
export const challanSchema=z.object({customerId:z.string().min(1),items:z.array(z.object({productId:z.string(),quantity:z.coerce.number().int().positive()})).min(1)}).superRefine((v,ctx)=>{const ids=v.items.map(x=>x.productId);if(new Set(ids).size!==ids.length)ctx.addIssue({code:'custom',path:['items'],message:'Duplicate product lines are not allowed'});});
export const followupSchema=z.object({followUpDate:z.string().datetime(),note:z.string().min(1)});
