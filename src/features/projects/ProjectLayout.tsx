import type { ReactNode } from 'react';
import { NavLink, Outlet, useMatch, useParams } from 'react-router';
import { useView } from '../../app/context';
import { projectSummary } from '../../domain/views';
import { imagePool } from '../../domain/review';
import { Badge } from '../../ui/components';
import { AgentPanel, AgentPanelProvider, useAgentPanel } from '../../agent/ui/AgentPanel';
import { useAgentLayer } from '../../agent/ui/agentLayer';

export function ProjectLayout() {
  const { projectId = '' } = useParams();
  const agentLayer = useAgentLayer();
  const p = useView((t) => {
    const sum = projectSummary(t, projectId);
    // Found pictures not yet on a miniature.
    return sum ? { ...sum, pool: imagePool(t, projectId).filter((x) => !x.placed_on.length).length } : null;
  }, [projectId]);
  if (!p) {
    return <main className="page"><h1>Fant ikke prosjektet</h1><p><NavLink to="/">Til prosjektene</NavLink></p></main>;
  }
  return (
    <AgentPanelProvider>
      <ProjectGrid projectId={projectId}>
      <nav className="sidebar" aria-label="Prosjekt">
        <div className="sidebar-title">
          <span className="eyebrow">Prosjekt</span>
          <h2>{p.game.primary_name}</h2>
          {p.project.deleted_at && <Badge tone="warn">Slettet</Badge>}
        </div>
        <NavLink to="spill">Spillet</NavLink>
        <NavLink to="om-spillet">Om spillet</NavLink>
        <NavLink to="miniatyrer">Miniatyrene som liste <span className="small">{p.subject_count || ''}</span></NavLink>
        {agentLayer && <NavLink to="bilder">Fordel bilder <span className="small">{p.pool || ''}</span></NavLink>}
        <NavLink to="palett">Palett og prosess <span className="soon">snart</span></NavLink>
      </nav>
      <div className="project-main">
        <Outlet />
      </div>
      </ProjectGrid>
    </AgentPanelProvider>
  );
}

function ProjectGrid({ projectId, children }: { projectId: string; children: ReactNode }) {
  const { open } = useAgentPanel();
  const agentLayer = useAgentLayer();
  // R-9: the game page is the whole width, like the board game itself; its links lead to the other pages.
  const bare = !!useMatch('/p/:projectId/spill');
  return (
    <div className={`project ${!agentLayer ? 'no-agent' : open ? 'with-agent' : 'agent-closed'} ${bare ? 'project-bare' : ''}`}>
      {children}
      {agentLayer && <AgentPanel projectId={projectId} />}
    </div>
  );
}
