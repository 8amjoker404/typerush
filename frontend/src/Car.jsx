import {paints} from './data/colors'
export default function Car({id}){
 const roof=[
 'M17 17L30 8H51L69 17','M12 17L21 6H47L65 17','M17 17L37 10H54L70 17'
 ][id%3]
 return <svg viewBox="0 0 94 36" fill={paints[id]} strokeLinejoin="round">
 <ellipse cx="46" cy="31" rx="46" ry="4" fill="#110c20"/>
 <path d={roof+'H17'} stroke={paints[id]} strokeWidth="4"/>
 <path d={roof} fill="#191731"/>
 <path d="M40 8L36 17M46 9L58 16" stroke="#a6b9f2" opacity=".55" strokeWidth="3"/>
 {id%3!==1&&<path d="M9 18L6 11H1V8H19V11H10L14 18"/>}
 <path d="M3 16L24 15H64L84 19L92 24V30H4L1 26Z" stroke="#100e21" strokeWidth="1.5"/>
 <path d="M2 22L58 21L46 26H91V30H4Z" fill="#2b0e39" opacity=".42"/>
 <path d="M5 17L63 16L84 20L60 18Z" fill="#fff" opacity=".86"/>
 <path d="M32 27L58 22L54 27Z" fill="#251c38"/>
 <path d="M80 21H87L91 25H84Z" fill="#fffdd9"/>
 <path d="M2 18H12L9 22H2Z" fill="#ff2546"/>
 <path d="M1 30H93" stroke="#100e21" strokeWidth="2"/>
 {[19,72].map(x=><g key={x}><circle cx={x} cy="27" r="9" fill="#101020"/><circle cx={x} cy="27" r="5.8" fill="#393752" stroke="#d5d4e9" strokeWidth="1.5"/><circle cx={x} cy="27" r="3.5" fill="none" stroke="#a4a5bb" strokeWidth="3" strokeDasharray="2 2.4"/></g>)}
 </svg>
}
