  const HandleRowScroll = (id) => {
        const row = document.getElementById(`row ${id}`)
        if (!row) return
        row.scrollIntoView({ behavior: "smooth", block: "center" })
        row.classList.add("highlight")
        setTimeout(() => {
            row.classList.remove("highlight")
        }, 1500)
    }

    export default HandleRowScroll