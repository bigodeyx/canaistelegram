export function directoryStats(channels: number, groups: number, categories: number, views = 0) {
  const total = channels + groups;
  return [
    { value: total, label: "Grupos e canais ativos" },
    { value: total * 6200, label: "Membros estimados" },
    { value: views + total * 7100, label: "Acessos estimados" },
    { value: categories, label: "Categorias" },
  ];
}