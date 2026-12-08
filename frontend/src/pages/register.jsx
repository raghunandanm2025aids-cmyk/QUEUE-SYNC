
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { registerschema } from "../components/Formschema/registerschema";
import API from "../components/api";


function Register() {
    const navigate = useNavigate();
    const { register, handleSubmit, formState: { errors } } = useForm({
        resolver: zodResolver(registerschema)
    })
    const onSubmitdata = async (data) => {
        try {
            console.log("success")
            const response = await API.post("/api/user/register", data)

            if (response.data.success === true) {
                alert("registered successful")
                navigate("/login", { state: data })
            }
        } catch (error) {
            console.log(error.response.data)
        }
    }
    return (
        <div>
            <h1> Register page </h1>
            <form onSubmit={handleSubmit(onSubmitdata)}>
                <input type="text" placeholder="Enter username" name="username" {...register("name")} />
                <p>{errors.name?.message}</p>
                <input type="password" placeholder="Enter password" name="password" {...register("password")} />
                <p>{errors.password?.message}</p>
                <input type="email" placeholder="Enter email" name="email" {...register("email")} />
                <p>{errors.email?.message}</p>
                <input type="number" placeholder="Enter age" name="numbercd"  {...register("age")} />
                <p>{errors.age?.message}</p>
                <button type="submit">Login</button>
            </form>
        </div>
    )
}
export default Register;
