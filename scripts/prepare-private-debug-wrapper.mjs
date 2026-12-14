import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {copyFileSync,existsSync,mkdirSync,readFileSync,realpathSync,writeFileSync} from 'node:fs';
import {dirname,resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';

const repository=realpathSync(fileURLToPath(new URL('..',import.meta.url)));
const packageId='za.co.cakeconnect.staging';
const privateUrl='https://cake-connect-neon-staging.pages.dev/neon-customer.html';
function outsideSource(root){
 const target=resolve(root);let existing=target;
 while(!existsSync(existing))existing=dirname(existing);
 const ancestor=realpathSync(existing);
 if(ancestor===repository||ancestor.startsWith(repository+sep))throw Error('Debug wrapper must be outside the application source');
 return target;
}
function versionCode(value){if(!Number.isSafeInteger(value)||value<1||value>2100000000)throw Error('A positive Android version code is required');}
export function prepare(root,version,source){
 versionCode(version);root=outsideSource(root);
 if(!/^[a-f0-9]{40}$/.test(source)||/^0{40}$/.test(source))throw Error('Exact source SHA is required');
 const actual=execFileSync('git',['-C',repository,'rev-parse','HEAD'],{encoding:'utf8'}).trim();
 if(source!==actual)throw Error('Requested source does not match the checked-out Cake commit');
 mkdirSync(resolve(root,'www'),{recursive:true});
 for(const file of ['package.json','package-lock.json'])copyFileSync(resolve(repository,'android-staging',file),resolve(root,file));
 writeFileSync(resolve(root,'www/index.html'),'<!doctype html><html><meta name="viewport" content="width=device-width,initial-scale=1"><body>Private Cake Connect staging requires a network connection. No offline bookings or payments are accepted.</body></html>');
 writeFileSync(resolve(root,'capacitor.config.json'),JSON.stringify({appId:packageId,appName:'Cake Connect',webDir:'www',server:{androidScheme:'https',url:privateUrl,allowNavigation:['siboniisozulu.cloudflareaccess.com']}},null,2)+'\n');
 const metadata={application:'cake',packageId,sourceCommit:source,versionCode:version,minSdk:26,privateUrl,signing:'EPHEMERAL_DEBUG_DIAGNOSTIC_ONLY',upgradeCompatibility:'NOT VERIFIED: preserve installed app data; never uninstall to hide signer mismatch',hostedAcceptance:'NOT RUN',physicalAcceptance:'NOT RUN',icon:{path:'icon.svg',sha256:createHash('sha256').update(readFileSync(resolve(repository,'icon.svg'))).digest('hex')}};
 writeFileSync(resolve(root,'debug-build.json'),JSON.stringify(metadata,null,2)+'\n');
 return metadata;
}
export function finalize(root,version){
 versionCode(version);root=outsideSource(root);
 const gradlePath=resolve(root,'app/build.gradle'),gradle=readFileSync(gradlePath,'utf8');
 if(!gradle.includes('applicationId "'+packageId+'"'))throw Error('Unexpected private Cake package identity');
 const variables=resolve(root,'variables.gradle'),before=readFileSync(variables,'utf8');
 if(!/minSdkVersion = \d+/.test(before))throw Error('Expected generated Android SDK configuration');
 writeFileSync(variables,before.replace(/minSdkVersion = \d+/,'minSdkVersion = 26'));
 writeFileSync(gradlePath,gradle.replace(/versionCode \d+/,'versionCode '+version).replace(/versionName "[^"]+"/,'versionName "0.2.debug.'+version+'"'));
 const image=resolve(root,'app/src/main/res/drawable-nodpi/konexa_brand_launcher.png');mkdirSync(dirname(image),{recursive:true});
 execFileSync('rsvg-convert',['-w','192','-h','192',resolve(repository,'icon.svg'),'-o',image],{stdio:'pipe'});
 const manifest=resolve(root,'app/src/main/AndroidManifest.xml'),xml=readFileSync(manifest,'utf8');
 if(!xml.includes('@mipmap/ic_launcher'))throw Error('Unexpected generated launcher resources');
 writeFileSync(manifest,xml.replaceAll('@mipmap/ic_launcher_round','@drawable/konexa_brand_launcher').replaceAll('@mipmap/ic_launcher','@drawable/konexa_brand_launcher'));
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [mode,root,raw,source]=process.argv.slice(2),version=Number(raw);
 if(mode==='prepare')prepare(root,version,source);
 else if(mode==='finalize')finalize(root,version);
 else throw Error('Expected prepare or finalize');
}
