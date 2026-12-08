import { useState } from 'react'
import { useNavigate } from 'react-router-dom'


function Login() {
    const navigate = useNavigate()

    const [formdata, setFormdata] = useState({
        email: "",
        password: ""
    })

    function handleChange(e) {
        e.preventDefault();
        setFormdata({
            ...formdata,
            [e.target.name]: e.target.value
        })
    }


    const handleSubmit = (event) => {
        event.preventDefault()
        console.log(formdata)
        alert("Login successful")
        navigate("/Dashboard", {
            state: formdata
        })
    }

    return (
        <div>
            <h1>Login Page</h1><br></br>

            <form onSubmit={handleSubmit}>
                <input type="email" placeholder="Enter Email" name="email" onChange={handleChange} />
                <br /><br />
                <input type="password" placeholder="Enter password" name="password" onChange={handleChange} />
                <br /><br />
                <button type="submit">Login</button>
            </form>
        </div>
    )
}

export default Login