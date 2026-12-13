/** Category colours for charts, picked to stay distinct on the dark surface. */
const CATEGORY_COLORS = ['#C6F432', '#FFB38A', '#8FD3FF', '#C9A7FF', '#F5E07A', '#7FE0B5', '#FF8FB1']
export const NONE_COLOR = '#6B7363'

export const categoryColor = (index: number): string => CATEGORY_COLORS[index % CATEGORY_COLORS.length]
