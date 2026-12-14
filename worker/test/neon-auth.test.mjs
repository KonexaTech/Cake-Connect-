import test from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPair,exportJWK,createLocalJWKSet,SignJWT,jwtVerify} from 'jose';
import {neonJwtOptions,verifiedNeonSubject} from '../src/neon-auth.js';
const base='https://fixture.neonauth.example.test/neondb/auth';
const {privateKey,publicKey}=await generateKeyPair('EdDSA');
const jwk={...await exportJWK(publicKey),kid:'managed-fixture'};
const resolver=createLocalJWKSet({keys:[jwk]});
async function token(claims={}) {
 const now=Math.floor(Date.now()/1000);
 return new SignJWT({iss:new URL(base).origin,sub:'fixture-driver',iat:now,exp:now+900,...claims}).setProtectedHeader({alg:'EdDSA',kid:jwk.kid}).sign(privateKey);
}
test('managed Neon tokens without an audience verify against the configured JWKS and origin issuer',async t=>{
 const options=neonJwtOptions(base);
 assert.equal(options.issuer,new URL(base).origin);assert.equal(Object.hasOwn(options,'audience'),false);
 assert.equal((await jwtVerify(await token(),resolver,options)).payload.sub,'fixture-driver');
 t.mock.method(globalThis,'fetch',async(input)=>{assert.equal(String(input),base+'/.well-known/jwks.json');return Response.json({keys:[jwk]});});
 assert.equal(await verifiedNeonSubject(new Request('https://cake.example/api/me',{headers:{authorization:'Bearer '+await token()}}),{NEON_AUTH_URL:base}),'fixture-driver');
});
test('missing/expired/future-age identity claims and foreign or path-bearing issuers fail closed',async()=>{
 const now=Math.floor(Date.now()/1000),options=neonJwtOptions(base);
 for(const claims of [{iss:'https://other.example'},{iss:base},{exp:now-1},{iat:now-1000},{sub:undefined},{iat:undefined},{exp:undefined}])
   await assert.rejects(jwtVerify(await token(claims),resolver,options));
 for(const invalid of ['http://auth.example','https://user:pass@auth.example','https://auth.example?key=bad','https://auth.example/#fragment'])assert.throws(()=>neonJwtOptions(invalid));
 assert.equal(await verifiedNeonSubject(new Request('https://cake.example/api/me'),{NEON_AUTH_URL:base}),null);
});
