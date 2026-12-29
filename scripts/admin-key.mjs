import {randomBytes} from "node:crypto";
import {existsSync,readFileSync,appendFileSync} from "node:fs";

const file=".env.local";
const env=existsSync(file)?readFileSync(file,"utf8"):"";
const key=env.match(/^ADMIN_KEY=([a-f0-9]{64})\r?$/m)?.[1];
if(!key&&/^\s*ADMIN_KEY\s*=/m.test(env))throw Error("Проверьте ADMIN_KEY в .env.local");
const value=key??randomBytes(32).toString("hex");
if(!key)appendFileSync(file,"\nADMIN_KEY="+value+"\n",{mode:0o600});
console.log("Личный ключ для http://localhost:3000/admin — не публикуйте его и не отправляйте в чат.");
console.log(value);
