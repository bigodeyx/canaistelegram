export function directoryStats(channels: number, groups: number, categories: number) {
  return [
    { value: groups, label: "Grupos cadastrados" },
    { value: channels, label: "Canais cadastrados" },
    { value: channels + groups, label: "Comunidades aprovadas" },
    { value: categories, label: "Categorias" },
  ];
}