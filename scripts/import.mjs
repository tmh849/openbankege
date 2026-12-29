import {readFileSync} from "node:fs";
import {tsImport} from "tsx/esm/api";
const {writeBank}=await tsImport("../src/lib/bank-write.ts",import.meta.url);
try{
  const write=process.argv[3]==="--publish";
  const result=await writeBank(JSON.parse(readFileSync(process.argv[2],"utf8")),write);
  console.log(write?"Добавлено":"Проверено без записи",result.count);
}catch(error){console.error(error.message);process.exitCode=1}
