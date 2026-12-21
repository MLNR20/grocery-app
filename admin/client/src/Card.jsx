/**
 * A bordered box for one part of a page.
 *
 * title adds a heading and pads the card. Leave it out for content that runs to
 * the edges, such as a table. `as` changes the element; className adds spacing,
 * size and the like.
 */
function Card({ title, as: Element = 'section', className = '', children }) {
  return (
    <Element className={`card ${title ? 'p-5' : ''} ${className}`}>
      {title && <h2 className="mb-3 font-semibold">{title}</h2>}
      {children}
    </Element>
  )
}

export default Card
