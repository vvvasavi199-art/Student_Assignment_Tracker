import express from 'express';import mongoose from 'mongoose';import cors from 'cors';import dotenv from 'dotenv';import bcrypt from 'bcryptjs';import jwt from 'jsonwebtoken';import {assignmentInput,credentials} from './validation.js';
dotenv.config();
const {MONGODB_URI,JWT_SECRET,PORT=5000,CLIENT_ORIGIN='http://localhost:5173'}=process.env;
if(!MONGODB_URI||!JWT_SECRET||JWT_SECRET.length<32||JWT_SECRET.startsWith('replace-with')){console.error('Configure MONGODB_URI and a unique JWT_SECRET (32+ characters) in server/.env');process.exit(1);}
const User=mongoose.model('User',new mongoose.Schema({name:String,email:{type:String,unique:true,required:true},passwordHash:{type:String,required:true}},{timestamps:true}));
const Assignment=mongoose.model('Assignment',new mongoose.Schema({
 owner:{type:mongoose.Schema.Types.ObjectId,required:true,index:true},
 title:String,
 subject:String,
 deadline:String,
 description:String,
 completed:Boolean,
 priority:{type:String,enum:['Low','Medium','High','Critical'],default:'Medium'},
 tags:[String],
 subtasks:[{title:String,completed:{type:Boolean,default:false}}],
 reminderAt:String
},{timestamps:true}));
const app=express();app.use(cors({origin:CLIENT_ORIGIN.split(',').map(s=>s.trim())}));app.use(express.json({limit:'32kb'}));
const wrap=fn=>(req,res,next)=>Promise.resolve(fn(req,res,next)).catch(next);
const validate=(fn,body,res)=>{try{return fn(body)}catch(e){res.status(400).json({message:e.message});return null}};
const session=u=>({token:jwt.sign({sub:String(u._id)},JWT_SECRET,{expiresIn:'1d',algorithm:'HS256'}),user:{name:u.name,email:u.email}});
app.get('/api/health',(_req,res)=>res.json({status:'ok'}));
app.post('/api/register',wrap(async(req,res)=>{const data=validate(b=>credentials(b,true),req.body,res);if(!data)return;const u=await User.create({name:data.name,email:data.email,passwordHash:await bcrypt.hash(data.password,12)});res.status(201).json(session(u));}));
app.post('/api/login',wrap(async(req,res)=>{const data=validate(credentials,req.body,res);if(!data)return;const u=await User.findOne({email:data.email});if(!u||!await bcrypt.compare(data.password,u.passwordHash))return res.status(401).json({message:'Invalid email or password.'});res.json(session(u));}));
app.use('/api/assignments',(req,res,next)=>{try{const token=req.headers.authorization?.split(' ');if(token?.[0]!=='Bearer')throw Error();req.owner=jwt.verify(token[1],JWT_SECRET,{algorithms:['HS256']}).sub;if(!mongoose.isValidObjectId(req.owner))throw Error();next();}catch{res.status(401).json({message:'Please sign in again.'});}});
app.get('/api/assignments',wrap(async(req,res)=>res.json(await Assignment.find({owner:req.owner}).sort({deadline:1,createdAt:-1}))));
app.post('/api/assignments',wrap(async(req,res)=>{const data=validate(assignmentInput,req.body,res);if(data)res.status(201).json(await Assignment.create({...data,owner:req.owner}));}));
app.param('id',(req,res,next,id)=>mongoose.isValidObjectId(id)?next():res.status(404).json({message:'Assignment not found.'}));
app.put('/api/assignments/:id',wrap(async(req,res)=>{const data=validate(assignmentInput,req.body,res);if(!data)return;const a=await Assignment.findOneAndUpdate({_id:req.params.id,owner:req.owner},data,{new:true});a?res.json(a):res.status(404).json({message:'Assignment not found.'});}));
app.delete('/api/assignments/:id',wrap(async(req,res)=>{const a=await Assignment.findOneAndDelete({_id:req.params.id,owner:req.owner});a?res.status(204).end():res.status(404).json({message:'Assignment not found.'});}));
app.use((_req,res)=>res.status(404).json({message:'Not found.'}));app.use((err,_req,res,_next)=>{if(err.code===11000)return res.status(409).json({message:'Email already registered.'});if(err.status===400)return res.status(400).json({message:'Invalid request.'});console.error(err);res.status(500).json({message:'Server error. Try again.'});});
try{await mongoose.connect(MONGODB_URI);await User.init();app.listen(PORT,()=>console.log(`API listening on ${PORT}`));}catch(e){console.error('Database connection failed:',e.message);process.exit(1);}
