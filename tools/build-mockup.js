/* Packs tools/mockup-page.html and the assets it uses into one file, mockup.html, that opens anywhere by itself.
 * Run: node tools/build-mockup.js */
const fs = require('fs'), path = require('path'), here = __dirname;
const read = p => fs.readFileSync(path.join(here, p), 'utf8').replace(/\r\n/g, '\n').trimEnd();
let page = read('mockup-page.html');
page = page.replace(/<link rel="stylesheet" href="([^"]+)">/g, (_, p) => `<style>\n${read(p)}\n</style>`);
page = page.replace(/<script src="([^"]+)"><\/script>/g, (_, p) => { const js = read(p); if (js.includes('</script')) throw new Error(p + ' contains a closing script tag'); return `<script>\n${js}\n</script>`; });
fs.writeFileSync(path.join(here, '..', 'mockup.html'), page + '\n');
console.log('mockup.html', Math.round(page.length / 1024) + ' KB');
