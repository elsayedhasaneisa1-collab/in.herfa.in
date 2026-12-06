// Compatibility CLI: prints the same audited SQL; never put a password on the command line.
import {readFile} from 'node:fs/promises';
const [email,...extras]=process.argv.slice(2);
if(!email || extras.length || email.length>254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){
 console.error('Usage: node scripts/create-owner.mjs owner@your-domain.com\nSupply an email only. The SQL generates a strong password on the database server.');process.exit(1);
}
const template=await readFile(new URL('../supabase/create-owner.sql',import.meta.url),'utf8');
process.stdout.write(template.replace("'YOUR-EMAIL@example.com'",`'${email.toLowerCase().replaceAll("'","''")}'`));
