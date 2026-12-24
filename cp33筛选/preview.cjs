const http=require('http'),fs=require('fs'),path=require('path');
const dir=path.resolve('cp33/dist');
http.createServer((req,res)=>{
const file=path.resolve(dir,'.'+(req.url==='/'?'/index.html':req.url.split('?')[0]));
if(!file.startsWith(dir+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end();return}
res.setHeader('Content-Type',({'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.json':'application/json','.svg':'image/svg+xml'})[path.extname(file)]||'application/octet-stream');
fs.createReadStream(file).pipe(res)
}).listen(4833,'127.0.0.1',()=>console.log('http://127.0.0.1:4833/'))
