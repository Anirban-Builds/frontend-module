import { useState, useRef, useEffect } from "react"
import PLAY_IMG from "../../assets/images/play.png"
import PAUSE_IMG from "../../assets/images/pause.png"
import "../../styles/component/audioplayer.css"

const BAR_COUNT = 40
const BAR_HEIGHTS = Array.from({ length: BAR_COUNT }, () => 0.3 + Math.random() * 0.7)


export const AudioPlayer = ({ src })=>{

    useEffect(()=>{
        const audio = audioRef.current
        if(!audio) return
        const handleLoadedMetadata = () => setDuration(audio.duration)
        const handleTimeUpdate = () => setCurrentTime(audio.currentTime)
        const handleEnded = () => { setIsPlaying(false); setCurrentTime(0)}
        audio.addEventListener("loadedmetadata", handleLoadedMetadata)
        audio.addEventListener("timeupdate", handleTimeUpdate)
        audio.addEventListener("ended", handleEnded)
        return () => {
        audio.removeEventListener("loadedmetadata", handleLoadedMetadata);
        audio.removeEventListener("timeupdate", handleTimeUpdate)
        audio.removeEventListener("ended", handleEnded)
        }
    }, [src])

    const audioRef = useRef(null)
    const barRef = useRef(null)
    const [isPlaying, setIsPlaying] = useState(false)
    const [currentTime, setCurrentTime] = useState(0)
    const [duration, setDuration] = useState(0)
    const progressRatio = duration ? currentTime / duration : 0
    const activeBarCount = Math.floor(progressRatio * BAR_COUNT)

    const formatTime = (seconds) => {
    if (!seconds || isNaN(seconds)) return "0:00"
    const m = Math.floor(seconds / 60)
    const s = Math.floor(seconds % 60).toString().padStart(2, "0")
    return `${m}:${s}`
    }

    const togglePlay = ()=>{
    const audio = audioRef.current
    if(!audio) return
    if(audio.paused){audio.play(); setIsPlaying(true)}
    else{audio.pause(); setIsPlaying(false)}}

    const handleBarSeek = (time) => {
    const audio = audioRef.current
    const bar = barRef.current
    if (!audio || !bar || !duration) return
    const rect = bar.getBoundingClientRect()
    const ratio = Math.min(Math.max((time - rect.left) / rect.width, 0), 1)
    audio.currentTime = ratio * duration
    setCurrentTime(ratio * duration)
  }
  const handleBarClick = (e) => handleBarSeek(e.clientX)

  const handleBarDrag = (e) => {
    if (e.buttons !== 1) return // left click
    handleBarSeek(e.clientX)
  }



return(
    <div className="audioplayer-main-div">
        <audio ref={audioRef} src={src} style={{display : "none"}}/>
        <button
        onClick={togglePlay}
        >
            {isPlaying ? <img src= {PAUSE_IMG}/>:<img src={PLAY_IMG}/>}
        </button>
         <div
         className="audioplayer-bar-div"
         ref={barRef}
         onClick={handleBarClick}
         onDrag={handleBarDrag}
         >
        {BAR_HEIGHTS.map((heightRatio, i) => (
        <div key={i} className={`audio-bar ${i < activeBarCount ? "active" : ""}`}
        style={{ height: `${heightRatio * 100}%` }} />
            ))}
         </div>
         <span className="audioplayer-durtime">{formatTime(duration)}</span>
    </div>
)

}