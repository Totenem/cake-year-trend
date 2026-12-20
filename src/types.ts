export type ShapeId = 'heart' | 'star' | 'circle' | 'cloud' | 'square' | 'diamond' | 'flag'
export type StyleId = 'chiffon' | 'chocolate' | 'strawberry' | 'tiramisu' | 'vanilla'
export type DecoId = 'none' | 'dots' | 'snow'
export type Format = 'post' | 'story'

export interface Design {
  style: StyleId
  frosting: string
  plate: string
  bg: string
  deco: DecoId
  collage?: boolean
  title: string
}

export interface Topper {
  id: string
  shape: ShapeId
  color: string
  stick: string
  text: string
  image?: string | null
  author?: string
  x: number // percent of stage width
  y: number // percent of stage height
}
