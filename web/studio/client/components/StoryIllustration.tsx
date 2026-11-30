// The scene director has already verified the catalog ID and the clinical cue.
export const illustrated=new Set(['drink.water','food.light_meal','food.chilli','food.banana']);
export function StoryIllustration({id}:{id:string}){
  return <svg className="story-drawing" viewBox="0 0 320 210" fill="none" aria-hidden="true">
    <ellipse cx="160" cy="176" rx="101" ry="12" fill="#234558" opacity=".09"/>
    {id==='drink.water'&&<g strokeLinejoin="round">
      <path d="M115 42 Q159 31 206 42l-12 120q-32 18-67 0z" fill="#e4f8fb" stroke="#508391" strokeWidth="3"/>
      <g className="water-rise"><path d="M122 88q18-10 39-2t38-1l-8 74q-29 16-60 0z" fill="#6bb9cf"/>
      <path d="M123 89q17-10 36-2t39-1" stroke="#b6e8ed" strokeWidth="4"/></g>
      <ellipse cx="160" cy="42" rx="45" ry="8" stroke="#508391" strokeWidth="3" fill="#f5fcfd"/>
      <path d="m126 59 8 83" stroke="white" strokeWidth="5" strokeLinecap="round"/>
      <path className="water-drop" d="M163 17c0 0-7 9-7 13a7 7 0 0 0 14 0c0-5-7-13-7-13z" fill="#3797b8"/>
    </g>}
    {id==='food.light_meal'&&<>
      <ellipse cx="160" cy="146" rx="111" ry="29" fill="#b1cbd0" stroke="#718e99" strokeWidth="2.5"/>
      <ellipse cx="160" cy="139" rx="111" ry="28" fill="#fffaf0" stroke="#74929a" strokeWidth="3"/>
      <ellipse cx="160" cy="139" rx="91" ry="20" stroke="#c1d5d4" strokeWidth="2"/>
      <g className="meal-serve"><path d="M87 137c2-13 9-21 20-22 1-13 13-17 23-15 9-13 28-9 32 2 13-1 23 8 22 20l8 11c-21 12-86 21-105 4z" fill="#f1d699" stroke="#b0945e" strokeWidth="2.6"/>
      <path d="m108 125 7-5m12 12 8-5m-1-15 7-3m10 13 7-5m8 8 6-3" stroke="#fff1c9" strokeWidth="4" strokeLinecap="round"/>
      <path d="M183 134q-7-12 3-18-5-12 7-15 9-9 17 2 14-1 14 12 11 6 4 16-15 13-45 3" fill="#71a082" stroke="#4c785f" strokeWidth="2.6"/>
      <path d="m190 129 20-17m-15 14v-8m7 2 8 0" stroke="#c4d9ac" strokeWidth="2.7" strokeLinecap="round"/>
      <path d="M171 140q5-14 18-10l13 8q-11 11-31 2" fill="#dd8751" stroke="#b76c47" strokeWidth="2"/></g>
      <g className="meal-steam" stroke="#88a19d" opacity=".7" strokeWidth="3" strokeLinecap="round"><path d="M128 89c-12-11 10-17 0-29m25 24c-9-12 8-17 1-30"/></g>
    </>}
    {id==='food.chilli'&&<g className="food-arrive">
      <path d="M61 145c32 12 74-1 99-30 20-23 22-47 43-53 16-4 33 6 34 22 1 20-27 47-60 66-38 20-86 25-116-5z" fill="#da6651" stroke="#9e493c" strokeWidth="3"/>
      <path d="M92 151q48 1 86-32" stroke="#f89e77" strokeWidth="5" strokeLinecap="round"/>
      <path d="M195 68q8-12 24-10c7-12 8-19 5-30l7-3c6 11 6 23-2 36 7 4 13 11 14 21l-13-7-6 6-5-10-12 4z" fill="#608357" stroke="#4d6a48" strokeWidth="2.5"/>
    </g>}
    {id==='food.banana'&&<g className="food-arrive" strokeWidth="3" strokeLinejoin="round">
      <path d="M74 81c15 62 86 77 131 25 17-21 22-42 23-61l10 1c7 34-7 81-42 107-53 38-115 14-130-54z" fill="#efba49" stroke="#b18a37"/>
      <path d="M74 81c25 43 74 57 111 30 25-18 37-46 41-68l7 1c3 30-10 65-38 87-42 29-102 20-121-50z" fill="#f6d275" stroke="#bc9448"/>
      <path d="M163 138q27-6 49-35" stroke="#ffea9b" strokeLinecap="round"/>
      <path d="m224 48 2-21 12 2-1 20z" fill="#83905d" stroke="#6f794c"/><path d="m69 85-4-8 5-4 7 9z" fill="#7f6545" stroke="#7f6545"/>
    </g>}
  </svg>;
}
