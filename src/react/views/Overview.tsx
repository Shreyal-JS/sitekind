import BlueprintSummary from '../BlueprintSummary';
import type {WorkspaceProps} from '../workspace';
export default function Overview({project,d,setView}:WorkspaceProps){return <BlueprintSummary d={d} project={project} setView={setView}/>}
