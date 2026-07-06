import Cancelbutton from "./Cancelbtn"
import "../../styles/component/overlaydiv.css"

export const Overlay = ({setState, children})=>{
    return(
        <div className="overlay-main-div">
            {children}
            <Cancelbutton
            setState={setState}
            booltype={true}
            />
        </div>
    )
}