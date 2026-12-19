/* Compact team cards only in the v47 Teams listing. No feed or global styles. */
const poolCardStyles=`
.pool-teams [data-pool-team-result] .pool-team-grid{grid-template-columns:repeat(4,minmax(0,1fr));gap:20px;align-items:stretch}
.pool-teams [data-pool-team-result] .v47-pool-team-card{margin:15px 0 0;border:1px solid #36383d;border-radius:20px;overflow:hidden;display:flex;flex-direction:column;min-width:0;min-height:280px;background:#1b1c20;color:#f4f4f5}
.pool-teams .v47-pool-team-card__top{box-sizing:border-box;display:flex;align-items:flex-start;justify-content:space-between;gap:10px;min-height:122px;padding:17px 18px;--team-tone:#214e5a;background:linear-gradient(135deg,var(--team-tone),#252738 95%);border-bottom:1px solid #ffffff22}
.pool-teams [data-team-tone='1'] .v47-pool-team-card__top{--team-tone:#4a376e}
.pool-teams [data-team-tone='2'] .v47-pool-team-card__top{--team-tone:#624036}
.pool-teams [data-team-tone='3'] .v47-pool-team-card__top{--team-tone:#345148}
.pool-teams .v47-pool-team-card__mark{box-sizing:border-box;display:grid;place-items:center;flex:0 0 86px;width:86px;height:86px;overflow:hidden;border:1px solid #dedeee3b;border-radius:16px;background:#161820;box-shadow:0 2px 8px #1213185e;font-size:25px;font-weight:750;line-height:1;color:#f8f8ff}
.pool-teams .v47-pool-team-card__mark img{display:block;width:100%;height:100%;object-fit:contain}
.pool-teams .v47-pool-team-card__top>.badge{align-self:flex-start;flex:0 1 auto;max-width:100%;white-space:normal;text-align:center}
.pool-teams .v47-pool-team-card__body{min-width:0;padding:16px 18px 14px;flex:1}
.pool-teams .v47-pool-team-card__body h3{overflow-wrap:anywhere;font-size:18px;line-height:1.3;margin:0}
.pool-teams .v47-pool-team-card__body p{margin:6px 0 0;overflow-wrap:anywhere;color:#b8bac4}
.pool-teams .v47-pool-team-card__footer{border-top:1px solid #ffffff15;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;min-height:52px;padding:11px 18px}
.pool-teams .v47-pool-team-card__footer .muted{color:#b8bac4}
.pool-teams .v47-pool-team-card__member-list{display:flex;align-items:center;gap:7px}
.pool-teams .v47-pool-team-card__avatar{display:inline-grid;place-items:center;border-radius:50%;width:22px;height:22px;background:#37394b;color:#f2f1fc;font-size:9px;font-weight:750;box-shadow:0 0 0 1px #1b1c20}
.pool-teams .v47-pool-team-card__avatar+.v47-pool-team-card__avatar{margin-left:-12px}
.event-light .pool-teams [data-pool-team-result] .v47-pool-team-card{background:#fafafa;color:#1d1d20;border-color:#d1d2d8}
.event-light .pool-teams .v47-pool-team-card__body p,.event-light .pool-teams .v47-pool-team-card__footer .muted{color:#575862}
.event-light .pool-teams .v47-pool-team-card__footer{border-color:#d6d6dd}
@media(max-width:1050px){.pool-teams [data-pool-team-result] .pool-team-grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}}
@media(max-width:790px){.pool-teams [data-pool-team-result] .pool-team-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}}
@media(max-width:520px){.pool-teams [data-pool-team-result] .pool-team-grid{grid-template-columns:1fr;gap:12px}.pool-teams .v47-pool-team-card__mark{width:68px;height:68px;flex-basis:68px;font-size:21px}.pool-teams .v47-pool-team-card__top{min-height:104px}}
`;
const cardRenderer=String.raw`function poolTeamResult(t){
 if(!poolMatches(t))return '<p class="muted pool-empty">'+pp('No teams match your search or filters.')+'</p>';
 const initials=value=>String(value||'').trim().split(/\s+/u).filter(Boolean).slice(0,2).map(word=>Array.from(word)[0]).join('').toLocaleUpperCase()||'•';
 const name=String(t.name||''),tone=Array.from(name).reduce((acc,char)=>(acc+char.codePointAt(0))%4,0);
 const picture=s.applyDraft?.name===name&&s.applyDraft?.coverName&&teamCoverPreview?.name===s.applyDraft.coverName&&teamCoverPreview.url?.startsWith('blob:')?teamCoverPreview.url:'';
 const mark=picture?'<img src="'+esc(picture)+'" alt="" decoding="async">':esc(initials(name));
 const avatars=(Array.isArray(t.memberNames)?t.memberNames.slice(0,3):[]).filter(Boolean).map(member=>'<span class="v47-pool-team-card__avatar" aria-hidden="true">'+esc(initials(member))+'</span>').join('');
 return '<div class="pool-team-'+(s.poolLayout==='list'?'list':'grid')+'"><article class="v47-pool-team-card" data-team-tone="'+tone+'"><div class="v47-pool-team-card__top"><span class="v47-pool-team-card__mark" aria-hidden="true">'+mark+'</span>'+badge(t.registered?'Registered':'Not registered',t.registered?'good':'')+'</div><div class="v47-pool-team-card__body"><h3 data-no-i18n>'+esc(name)+'</h3>'+(t.slogan?'<p class="small muted" data-no-i18n>'+esc(t.slogan)+'</p>':'')+'</div><footer class="v47-pool-team-card__footer"><div class="v47-pool-team-card__member-list">'+avatars+'<span class="small muted">'+esc(t.size)+' members</span></div>'+btn('etab:team','View team')+'</footer></article></div>';
}`;

export default function addV47PoolTeamCards(source){
 const before=`return '<section class="pool-teams"><div class="pool-list-head">`;
 if(source.split(before).length!==2)throw Error('v47 team listing hook changed.');
 const oldCard=/function poolTeamResult\(t\)\{[^\n]*\n[^\n]*\n\}/g;
 if([...source.matchAll(oldCard)].length!==1)throw Error('v47 team card hook changed.');
 return source.replace(before,()=>`return '<section class="pool-teams">'+v47PoolTeamCardStyles+'<div class="pool-list-head">`)
  .replace(oldCard,()=>`const v47PoolTeamCardStyles=${JSON.stringify('<style data-v47-pool-card-style>'+poolCardStyles+'</style>')};\n`+cardRenderer);
}
