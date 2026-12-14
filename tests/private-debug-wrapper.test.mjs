import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {prepare,finalize} from '../scripts/prepare-private-debug-wrapper.mjs';
test('diagnostic Cake wrapper pins private routing, source and identity without a permanent signer or readiness claim',()=>{
 const root=mkdtempSync(join(tmpdir(),'cake-debug-wrapper-'));
 try{
  const source=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
  const result=prepare(root,12,source),config=JSON.parse(readFileSync(join(root,'capacitor.config.json')));
  assert.equal(config.appId,'za.co.cakeconnect.staging');assert.equal(config.server.url,'https://cake-connect-neon-staging.pages.dev/neon-customer.html');
  assert.deepEqual(config.server.allowNavigation,['siboniisozulu.cloudflareaccess.com']);assert.equal(result.minSdk,26);assert.equal(result.sourceCommit,source);assert.equal(result.signing,'EPHEMERAL_DEBUG_DIAGNOSTIC_ONLY');assert.equal(result.hostedAcceptance,'NOT RUN');
  const pkg=JSON.parse(readFileSync(join(root,'package.json'))),lock=JSON.parse(readFileSync(join(root,'package-lock.json')));
  assert.equal(pkg.dependencies['@capacitor/android'],'7.6.9');assert.equal(pkg.overrides.tar,'8.0.5');assert.deepEqual(pkg.dependencies,lock.packages[''].dependencies);
  assert.throws(()=>prepare(root,12,'f'.repeat(40)),/does not match/);assert.throws(()=>prepare(root,0,source),/version/);assert.throws(()=>prepare(resolve('generated-debug'),12,source),/outside/);
  mkdirSync(join(root,'android/app'),{recursive:true});writeFileSync(join(root,'android/app/build.gradle'),'android { defaultConfig { applicationId "com.unrelated.app" } }');
  assert.throws(()=>finalize(join(root,'android'),12),/identity/);
 }finally{rmSync(root,{recursive:true,force:true});}
});

test('owner-signed Cake wrapper uses the reviewed lockfile and exact private Access route', () => {
  const workflow = readFileSync('.github/workflows/android-device-qa.yml', 'utf8');
  const wrapper = workflow.split('- name: Generate isolated Android wrapper')[1]
    .split('- name: Verify APK identity, signature and provenance')[0];
  assert.match(workflow, /if: github\.event\.repository\.private == true/);
  assert.match(wrapper, /android-staging\/package-lock\.json/);
  assert.match(wrapper, /npm ci --ignore-scripts/);
  assert.match(wrapper, /npm audit --audit-level=high/);
  const config = JSON.parse(wrapper.match(/cat > capacitor\.config\.json <<'JSON'\n\s*(\{[^\n]+\})/)[1]);
  assert.equal(config.appId, 'za.co.cakeconnect.staging');
  assert.deepEqual(config.server, {
    androidScheme: 'https',
    url: 'https://cake-connect-neon-staging.pages.dev/neon-customer.html',
    allowNavigation: ['siboniisozulu.cloudflareaccess.com'],
  });
  assert.match(workflow, /archive\.read\("assets\/capacitor\.config\.json"\)/);
});
