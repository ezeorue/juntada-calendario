export const PROFILE_COLORS = [
  { name: 'Violeta', value: '#7C5CFF' },
  { name: 'Coral', value: '#FF6F91' },
  { name: 'Durazno', value: '#FF9F6E' },
  { name: 'Ámbar', value: '#F4B740' },
  { name: 'Lima', value: '#9BC53D' },
  { name: 'Menta', value: '#1FAF84' },
  { name: 'Turquesa', value: '#2AB7C9' },
  { name: 'Cielo', value: '#3A9BFF' },
  { name: 'Índigo', value: '#5E7BFF' },
  { name: 'Orquídea', value: '#C06CF0' },
  { name: 'Rosa', value: '#FF7AC6' },
  { name: 'Grafito', value: '#6C6A8A' },
]

export const DEFAULT_COLOR = PROFILE_COLORS[0].value

export function isValidHexColor(value) {
  return /^#[0-9a-fA-F]{6}$/.test(String(value ?? ''))
}

export function hexToRgba(hex, alpha = 1) {
  if (!isValidHexColor(hex)) return `rgba(109, 74, 255, ${alpha})`
  const value = hex.slice(1)
  const red = parseInt(value.slice(0, 2), 16)
  const green = parseInt(value.slice(2, 4), 16)
  const blue = parseInt(value.slice(4, 6), 16)
  return `rgba(${red}, ${green}, ${blue}, ${alpha})`
}

export function contrastText(hex) {
  if (!isValidHexColor(hex)) return '#ffffff'
  const value = hex.slice(1)
  const channels = [0, 2, 4].map((offset) => {
    const channel = parseInt(value.slice(offset, offset + 2), 16) / 255
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  })
  const luminance = 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2]
  return luminance > 0.62 ? '#241f33' : '#ffffff'
}

export function initials(username) {
  const clean = String(username ?? '').trim()
  if (!clean) return '?'
  const parts = clean.split(/[\s_.-]+/).filter(Boolean)
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase()
  return clean.slice(0, 2).toUpperCase()
}

export function colorName(value) {
  return PROFILE_COLORS.find((color) => color.value.toLowerCase() === String(value).toLowerCase())?.name ?? 'Personalizado'
}
