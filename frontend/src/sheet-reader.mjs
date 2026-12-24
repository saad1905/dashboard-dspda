const schema = {
  PROJETS:'id_projet intitule nature axe_strategique description responsable contributeurs priorite statut avancement date_debut date_fin_prevue date_fin_reelle source_financement prestataire budget_estime budget_consomme charge_jh beneficiaires realisations prochaines_etapes niveau_alerte contraintes commentaires date_maj ligne_source verification_import',
  ACTIONS:'id_action id_projet action responsable date_echeance statut priorite date_realisation commentaire',
  RISQUES:'id_risque id_projet description niveau probabilite impact mesure_corrective responsable date_detection date_resolution statut',
  HISTORIQUE:'id_suivi id_projet date_suivi avancement statut niveau_alerte realisation commentaire'
};
export async function readPortfolio(client,spreadsheetId) {
  if (!/^[A-Za-z0-9_-]{15,}$/.test(spreadsheetId ?? ''))
    throw new Error('Structure : identifiant de feuille incorrect.');
  const params=new URLSearchParams({valueRenderOption:'UNFORMATTED_VALUE',dateTimeRenderOption:'FORMATTED_STRING'});
  ['PROJETS!A:AA','ACTIONS!A:I','RISQUES!A:K','HISTORIQUE!A:H'].forEach(v=>params.append('ranges',v));
  const {data}=await client.request({method:'GET',url:'https://sheets.googleapis.com/v4/spreadsheets/'+spreadsheetId+'/values:batchGet?'+params,timeout:20000});
  const result = {};
  const keys = new Set();
  Object.entries(schema).forEach(([tab,fields],i)=>{
    const [header,...rows]=data.valueRanges[i]?.values || [];
    const columns=fields.split(' ');
    if(!header || columns.some(k=>header.indexOf(k)<0 || header.indexOf(k)!==header.lastIndexOf(k)))
      throw new Error('Structure : vérifiez les colonnes de '+tab+'.');
    const ids=new Set();
    result[tab]=rows.filter(row=>row.some(x=>String(x??'').trim())).map(row=>{
      const item=Object.fromEntries(columns.map(k=>{
        const v=row[header.indexOf(k)];
        return [k,typeof v==='string'?v.trim():v??''];
      }));
      const id=item[columns[0]];
      if(!id || ids.has(id))throw new Error('Structure : identifiant manquant ou répété dans '+tab+'.');
      ids.add(id);
      if(i===0)keys.add(id);
      else if(!keys.has(item.id_projet))throw new Error('Structure : projet inconnu dans '+tab+'.');
      if('avancement' in item && item.avancement!=='' && (typeof item.avancement!=='number'||item.avancement<0||item.avancement>100))
        throw new Error('Structure : avancement hors de la plage 0 à 100 dans '+tab+'.');
      return item;
    });
  });
  if(!keys.size)throw new Error('Structure : le portefeuille est vide.');
  return {...result,readAt:new Date().toISOString()};
}

