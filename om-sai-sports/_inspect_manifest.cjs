const fs = require("fs");
const m = JSON.parse(fs.readFileSync("public/designs/manifest.json","utf8"));
const arr = Array.isArray(m) ? m : (m.designs || []);
console.log("count", arr.length);
for (const d of arr) console.log(JSON.stringify({id:d.id,title:d.title,category:d.category,image:d.image,thumb:d.thumb,colors:d.colors,accent:d.accent,madeFor:d.madeFor}));
