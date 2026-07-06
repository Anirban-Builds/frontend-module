import { useState } from "react"
import { useParams, useNavigate} from "react-router"
import ProjectCard from "./ProjectCard"
import NotFound from "../pages/404"
import PopupCard from "./popupCard"
import { useProj } from "../../contexts/ProjectContext"
import { ProjectComponentMap } from "../../projects/ProjectsCompMap"
import EXPAND_IMG from "../../assets/images/expand.png"
import SHRINK_IMG from "../../assets/images/shrink.png"
import BACK_IMG from "../../assets/images/back.png"
import CODE_IMG from "../../assets/images/code.png"
// import GithubLogo from "../../assets/images/github-logo.png"
import "../../styles/component/projrender.css"

const ProjCardRender = ({project,
                        deleteStatus,
                        setTags,
                        fetchProjects,
                        tags,
                        onProjStarfunc,
                        onProjForkfunc
                        }) => {
    return (
        <>
            {
                project.map((elem) =>(
                <ProjectCard
                key = {elem._id}
                projId={elem._id}
                imgUrl={elem.image}
                projtitle={elem.title}
                projTags={elem.tags}
                projDeploy={elem.deploy}
                deleteStatus={deleteStatus}
                setTags={setTags}
                fetchProjects={fetchProjects}
                tags={tags}
                repo={elem.repo}
                onProjStarfunc={onProjStarfunc}
                onProjForkfunc={onProjForkfunc}
                />
                ))
            }
        </>
    )
}

const ProjPageRender = () =>{
    const navigate = useNavigate()
    const {proj} = useProj()
    let { 'project-id': projectId } = useParams()
    const Project = ProjectComponentMap[projectId]
    const [full, setFull] = useState(false)
    const [popup, setPopup] = useState(false)
    const [msg, setMsg] = useState("")
    const [failurestate, setFailureState] = useState(true)
    const [padding, setPadding] = useState(!true)

    projectId = projectId.
            split("-").
            map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()).
            join(" ")
    const p = proj.find(p => p.title === projectId.toLowerCase())

    if(!Project){
        return <NotFound/>
    }
    const toggleFullscreen = () => {
        setFull(prev => !prev)
    }
    return(
      <>
       {
                popup && <PopupCard
                    message={msg}
                    setpopupState={setPopup}
                    failure={failurestate}
                />
        }
        <div
        className= {`projpage-layout`}
        >
            {!full && <div className="project-title">{
            projectId}
            </div>}
            <div className={`outer-banner-div ${full ? "full" : ""}`}>
            {!full &&
               <div className="proj-banner-div">
                <button className="proj-back-btn"
                onClick={()=>{navigate(-1)}}><img src={BACK_IMG}/>
                </button>
                <button className="proj-code-btn"
                onClick={()=>{window.open(p.repo, "_blank")}}>
                    {/* <img src={GithubLogo} className="git-logo" /> */}
                   <img src={CODE_IMG}/>
                </button>
            </div>}
            <div className={`fullsc-div ${full ? "active" : ""}`}
            >
                <button
            onClick={toggleFullscreen}>
                {!full ? <img src={EXPAND_IMG} />:
                        <img src={SHRINK_IMG}
                        />}
                </button>
                </div>
            </div>
            <div className={`proj-main-div ${padding ? "" : "no-pad"} ${full ? "full" : ""}`}
            >
                <Project
                popup = {popup}
                msg = {msg}
                setPopup = {setPopup}
                setMsg = {setMsg}
                full = {full}
                setFailureState = {setFailureState}
                setPadding = {setPadding}
                />
            </div>
        </div>
        </>
    )
}

export {ProjCardRender, ProjPageRender}