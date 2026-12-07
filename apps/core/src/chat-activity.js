export function chatActivity(kind,tool){
  if(kind==='assistant.delta')return 'writing';
  if(kind==='run.started'||kind==='tool.completed'||kind==='tool.failed')return 'working';
  if(kind!=='tool.started'&&kind!=='tool.progress')return undefined;
  if(kind==='tool.progress'&&tool==='_thinking')return 'thinking';
  if(tool==='web_search')return 'searching';
  if(['web_extract','browser','browser_navigate','browser_snapshot','browser_click'].includes(tool))return 'browsing';
  if(['search_files','grep','glob'].includes(tool))return 'searching_files';
  if(['read_file','read'].includes(tool))return 'reading';
  if(['write_file','patch'].includes(tool))return 'updating_files';
  if(['terminal','execute_code','run_command'].includes(tool))return 'running';
  return 'working';
}
