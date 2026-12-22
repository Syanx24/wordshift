// Two original sticker characters facing the word puzzle.
export default function Buddy({ star = false }) {
  const color = star ? '#ff8db1' : '#66e2b5';
  return <svg aria-hidden="true" className={'buddy ' + (star ? 'right' : 'left')} viewBox="0 0 280 270" fill="none">
    <ellipse cx="135" cy="248" rx="88" ry="9" fill="#272037" opacity=".14"/>
    <g transform={star ? 'translate(280) scale(-1 1)' : undefined} stroke="currentColor" strokeWidth="4.5" strokeLinejoin="round" strokeLinecap="round">
      <g fill="currentColor">
        <path d="M109 151Q118 218 57 206M152 160Q182 176 173 224" fill="none" strokeWidth="11"/>
        <path d="M80 104Q31 99 28 154M183 127Q222 150 235 103" strokeWidth="10" fill="none"/>
      </g>
      <g fill="white">
        <path d="M17 155C-1 164 10 193 26 192Q35 191 35 184C49 183 49 173 41 168L36 153Z"/>
        <path d="M29 173Q34 179 40 177M15 143Q28 148 40 144L41 156Q29 161 14 155Z"/>
        <path d="M224 98Q217 86 204 79C196 75 201 63 213 67L219 69L214 44C212 33 225 31 228 42L233 57L237 30C239 20 251 23 250 34L248 56L257 43C264 35 274 42 268 53L256 75Q253 91 242 101Z"/>
        <path d="M219 69Q235 68 238 80M224 90L249 98Q253 104 245 110L219 102Q216 93 224 90Z"/>
        <g transform="rotate(14 49 203)">
          <path d="M62 196C48 196 45 168 30 174C15 184 19 232 31 235Q49 237 57 213Z"/>
          <path d="M32 175Q20 202 32 234M47 187L41 192M51 192L46 197" strokeWidth="3"/>
        </g>
        <path d="M156 242L157 221Q160 208 178 214L188 217C210 205 227 225 222 241Z"/>
        <path d="M156 234H222M192 216L195 222M200 215L203 221" strokeWidth="3"/>
      </g>
      <g transform={star ? 'rotate(7 132 109)' : 'rotate(-12 132 109)'}>
        {star ? <path fill={color} d="M130 13Q138 6 145 16L164 48L199 39Q211 35 209 49L201 84L227 105Q239 114 226 121L196 135L198 169Q199 182 187 178L154 167L132 195Q124 203 117 192L102 163L66 169Q54 170 58 158L68 126L39 106Q28 97 41 90L75 75L72 39Q72 26 84 33L111 47Z"/> :
        <>
          <rect x="58" y="36" width="145" height="145" rx="32" fill="#28ad8c"/>
          <rect x="66" y="28" width="141" height="143" rx="31" fill={color}/>
          <path d="M81 61Q82 44 101 42" stroke="white" strokeWidth="6"/>
        </>}
        <g fill="white">
          <ellipse cx="127" cy="90" rx="15" ry="25"/>
          {star ? <path d="M151 92Q167 74 177 94" strokeWidth="6"/> : <ellipse cx="162" cy="89" rx="15" ry="25"/>}
        </g>
        <g fill="currentColor" stroke="none">
          <ellipse cx="132" cy="94" rx="8.8" ry="15"/>
          {!star && <ellipse cx="167" cy="93" rx="8.8" ry="15"/>}
          <circle cx="135" cy="87" r="3" fill="white"/>
          {!star && <circle cx="170" cy="86" r="3" fill="white"/>}
          <ellipse cx="101" cy="116" rx="11" ry="6" fill={star ? '#ff5474' : '#ff90a2'}/>
          <ellipse cx="182" cy="113" rx="9" ry="5" fill={star ? '#ff5474' : '#ff90a2'}/>
        </g>
        <path d="M117 122Q143 132 169 116C165 151 133 158 117 122Z" fill="currentColor"/>
        <path d="M130 137Q143 128 155 138Q144 149 130 137" stroke="none" fill="#ff7896"/>
      </g>
      <path d="M41 51L20 38M52 36L42 14M36 70L18 68" strokeWidth="5"/>
    </g>
  </svg>;
}
