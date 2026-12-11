import mongoose from 'mongoose';
const schema = new mongoose.Schema({listingId:{type:mongoose.Schema.Types.ObjectId,ref:'Listing',required:true},listingTitle:String,buyerId:{type:mongoose.Schema.Types.ObjectId,ref:'User',required:true},sellerId:{type:mongoose.Schema.Types.ObjectId,ref:'User',required:true},buyerName:String,sellerName:String,amount:{type:Number,required:true},quantity:{type:String,default:''},status:{type:String,enum:['Pending','Accepted','Declined','Completed','Cancelled'],default:'Pending'}},{timestamps:true});
export default mongoose.model('Order',schema);
