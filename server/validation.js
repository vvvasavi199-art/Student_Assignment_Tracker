export function assignmentInput(body={}) {
 const {title,subject,deadline,description='',completed=false,priority='Medium',tags=[],subtasks=[],reminderAt=''}=body;
 if(typeof title!=='string'||!title.trim()||title.length>120)throw Error('Enter a title (1–120 characters).');
 if(typeof subject!=='string'||!subject.trim()||subject.length>80)throw Error('Enter a subject (1–80 characters).');
 if(typeof deadline!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(deadline))throw Error('Choose a valid deadline.');
 const date=new Date(deadline+'T00:00:00Z');
 if(!Number.isFinite(+date)||date.toISOString().slice(0,10)!==deadline)throw Error('Choose a valid deadline.');
 if(typeof description!=='string'||description.length>1000||typeof completed!=='boolean')throw Error('Invalid assignment details.');
 if(!['Low','Medium','High','Critical'].includes(priority))throw Error('Choose a valid priority.');
 if(!Array.isArray(tags)||tags.length>8||tags.some(tag=>typeof tag!=='string'||tag.length>30))throw Error('Invalid tags.');
 if(!Array.isArray(subtasks)||subtasks.length>20||subtasks.some(item=>!item||typeof item.title!=='string'||item.title.length>120||typeof item.completed!=='boolean'))throw Error('Invalid subtasks.');
 if(typeof reminderAt!=='string'||(reminderAt&&Number.isNaN(Date.parse(reminderAt))))throw Error('Choose a valid reminder.');
 return {
  title:title.trim(),
  subject:subject.trim(),
  deadline,
  description:description.trim(),
  completed,
  priority,
  tags:[...new Set(tags.map(tag=>tag.trim()).filter(Boolean))],
  subtasks:subtasks.map(item=>({title:item.title.trim(),completed:item.completed})).filter(item=>item.title),
  reminderAt
 };
}
export function credentials(body={},register=false){
 const {email,password,name}=body;
 if(typeof email!=='string'||email.length>254||!/^\S+@\S+\.\S+$/.test(email.trim()))throw Error('Enter a valid email.');
 if(typeof password!=='string'||password.length<8||Buffer.byteLength(password)>72)throw Error('Password must be at least 8 characters and at most 72 bytes.');
 if(register&&(typeof name!=='string'||!name.trim()||name.length>80))throw Error('Enter your name.');
 return {email:email.trim().toLowerCase(),password,name:register?name.trim():undefined};
}
