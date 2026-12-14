import {assertNeonConnectionTarget} from './neon-host.js';
// Only already authenticated internal source handlers select the bridge role.
// Browser/API requests always retain cc_worker and their own JWT subject/RLS.
export function databaseTarget(env,bridge=false){
 const connectionString=bridge?env.DELIVERY_DATABASE_URL:(env.HYPERDRIVE?.connectionString||env.DATABASE_URL);
 if(!connectionString)throw Error('Database binding not configured');
 const role=bridge?env.EXPECTED_DELIVERY_NEON_ROLE:env.EXPECTED_NEON_ROLE;
 if(!env.EXPECTED_NEON_HOST||!role||(bridge&&role!=='cc_delivery_bridge'))throw Error('Expected isolated QA database target is not configured');
 assertNeonConnectionTarget(connectionString,env.EXPECTED_NEON_HOST,role);
 if(new URL(connectionString).pathname!=='/neondb')throw Error('Database target does not match the isolated QA database');
 return connectionString;
}
