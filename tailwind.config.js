export default {
  content:['./index.html','./src/**/*.{js,jsx}'],
  theme:{ extend:{
    colors:{ choco:'#3E2723', caramel:'#D7A86E', cream:'#FFF8F0', gold:'#C9A86A', ink:'#2B2B2B' },
    fontFamily:{ serif:['"Playfair Display"','"Amiri"','serif'], sans:['Inter','Cairo','sans-serif'], ar:['Cairo','sans-serif'] },
    keyframes:{ fadeUp:{'0%':{opacity:0,transform:'translateY(20px)'},'100%':{opacity:1,transform:'none'}} },
    animation:{ fadeUp:'fadeUp .7s ease both' }
  }}, plugins:[]
}
