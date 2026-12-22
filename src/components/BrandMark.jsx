// Dessin du logo EduPulse : un livre ouvert avec une coche. Les couleurs se règlent selon le fond sur lequel il est posé.
const BrandMark = ({ size = 24, left = '#fff', right = '#d1fae5', check = '#059669', className, style }) => (
    <svg width={size} height={size * (260 / 332)} viewBox="90 130 332 260" className={className} style={style} aria-hidden="true" focusable="false">
        <path d="M256 192C210 160 150 160 106 182V352C150 332 210 332 256 364Z" fill={left} />
        <path d="M256 192C302 160 362 160 406 182V352C362 332 302 332 256 364Z" fill={right} />
        <path d="M300 262l34 34 62-70" fill="none" stroke={check} strokeWidth="24" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
);

export default BrandMark;
