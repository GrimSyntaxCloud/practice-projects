const test=require('node:test'), assert=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm');
const {join}=require('node:path');
function load(){
  const elements=new Map;
  function el(tag,id){
    return {tag,id,value:'',firstChild:{nodeValue:'*'},children:[],setAttribute(key,val){this[key]=val},focus(){},addEventListener(){},appendChild(child){this.children.push(child);child.parentNode=this;if(child.id)elements.set(child.id,child);},remove(){if(this.parentNode)this.parentNode.children=this.parentNode.children.filter(c=>c!==this);for(const child of this.children)if(child.id)elements.delete(child.id);}};
  }
  const html=fs.readFileSync(join(__dirname,'../index.html'),'utf8');
  for(const m of html.matchAll(/<(input|span|main)\b[^>]*id="([^"]+)"/g))elements.set(m[2],el(m[1],m[2]));
  const win={},doc={getElementById:id=>elements.get(id)||null,createElement:tag=>el(tag)};
  const sandbox={window:win,document:doc};
  vm.runInNewContext(fs.readFileSync(join(__dirname,'../mpg.js'),'utf8'),sandbox);
  win.onload();
  function calculate(m,g){elements.get('miles').value=m;elements.get('gallons').value=g;elements.get('calculate_mpg').onclick();}
  return {elements,calculate,clear:()=>elements.get('clear_entries').onclick()};
}
test('first and repeated calculations update one result',()=>{
 const app=load();app.calculate('300','10');assert.equal(app.elements.get('mpg_result').value,'30.0');
 app.calculate('200','10');assert.equal(app.elements.get('mpg_result').value,'20.0');
});
test('clear works before calculating and when repeated',()=>{
 const app=load();assert.doesNotThrow(app.clear);assert.doesNotThrow(app.clear);
 app.calculate('100','10');app.clear();assert.equal(app.elements.has('mpg_result'),false);assert.doesNotThrow(app.clear);
});
test('invalid inputs do not leave stale results',()=>{
 const app=load();app.calculate('300','10');app.calculate('300','0');
 assert.equal(app.elements.has('mpg_result'),false);assert.match(app.elements.get('gallons_error').firstChild.nodeValue,/greater than zero/);
});
test('non-finite values rejected',()=>{
 const app=load();app.calculate('Infinity','10');assert.equal(app.elements.has('mpg_result'),false);assert.match(app.elements.get('miles_error').firstChild.nodeValue,/numeric/);
});
