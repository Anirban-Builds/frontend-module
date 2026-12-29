import "../../styles/component/cancelbtn.css"

const Cancelbutton = ({
  setState,
  booltype = false,
  make_elem_null = false,
  elem_id="",
  className = ""
  }) =>{
     const handleCancel = ()=>{
      booltype ? (setState(false)) : (setState(null))
      if(make_elem_null){
        document.getElementById(elem_id).value = ""
      }
    }
    return (
        <button type="button"
        className={`cancel-btn ${className}`}
      onClick={handleCancel}
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
        <line x1="6" y1="6" x2="18" y2="18" />
        <line x1="18" y1="6" x2="6" y2="18" />
    </svg>
    </button>
    )
}



export default Cancelbutton

