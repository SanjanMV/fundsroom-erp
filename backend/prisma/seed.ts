import { PrismaClient, Role, CustomerType, CustomerStatus, MovementType } from '@prisma/client';
import bcrypt from 'bcryptjs';
const prisma = new PrismaClient();
async function main(){
  const hash=await bcrypt.hash('Password@123',12);
  const admin=await prisma.user.upsert({where:{email:'admin@fundsroom.local'},update:{},create:{name:'System Admin',email:'admin@fundsroom.local',passwordHash:hash,role:Role.ADMIN}});
  await prisma.user.upsert({where:{email:'sales@fundsroom.local'},update:{},create:{name:'Sales User',email:'sales@fundsroom.local',passwordHash:hash,role:Role.SALES}});
  await prisma.user.upsert({where:{email:'warehouse@fundsroom.local'},update:{},create:{name:'Warehouse User',email:'warehouse@fundsroom.local',passwordHash:hash,role:Role.WAREHOUSE}});
  await prisma.user.upsert({where:{email:'accounts@fundsroom.local'},update:{},create:{name:'Accounts User',email:'accounts@fundsroom.local',passwordHash:hash,role:Role.ACCOUNTS}});
  const c=await prisma.customer.upsert({where:{id:'seed-customer'},update:{},create:{id:'seed-customer',name:'Rajesh Kumar',mobile:'9876543210',email:'rajesh@example.com',businessName:'Rajesh Traders',customerType:CustomerType.WHOLESALE,status:CustomerStatus.ACTIVE,address:'Bengaluru, Karnataka',notes:'Seed customer'}});
  const products=[['Laptop Pro 14','LAP-001','Electronics',50000,100,10,'Warehouse A'],['Wireless Mouse','MOU-001','Accessories',1200,50,10,'Warehouse A'],['Keyboard','KEY-001','Accessories',1800,30,5,'Warehouse B']];
  for(const [name,sku,category,price,stock,min,location] of products){const p=await prisma.product.upsert({where:{sku:String(sku)},update:{},create:{name:String(name),sku:String(sku),category:String(category),unitPrice:Number(price),currentStock:Number(stock),minimumStock:Number(min),location:String(location)}}); const exists=await prisma.stockMovement.findFirst({where:{productId:p.id}}); if(!exists) await prisma.stockMovement.create({data:{productId:p.id,quantity:Number(stock),type:MovementType.IN,reason:'Opening stock',createdById:admin.id}});}
  console.log('Seed complete',c.id);
}
main().finally(()=>prisma.$disconnect());
