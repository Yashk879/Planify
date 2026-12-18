
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { createPlan } from "../services/planService";

const CreatePlan = () => {
    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        title: "",
        description: "",
        category: "outing",
        scheduled_at: "",
    });

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        setError("");

        if (!formData.title.trim()) {
            setError("Please enter a plan title.");
            return;
        }

        try {
            setLoading(true);

            const planData = {
                title: formData.title.trim(),
                description: formData.description.trim(),
                category: formData.category,
                scheduled_at: formData.scheduled_at
                    ? new Date(formData.scheduled_at).toISOString()
                    : null,
            };

            const response = await createPlan(planData);

            if (response.success) {
                navigate("/plans");
            } else {
                setError(response.message || "Failed to create plan.");
            }
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Something went wrong. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="plans-page create-plan-page">
            <div className="page-heading">
                <div>
                    <h1>Create a New Plan</h1>
                    <p>
                        Bring your friends together and plan something memorable.
                    </p>
                </div>
            </div>

            <div className="create-plan-card">
                <div className="create-plan-intro">
                    <div className="create-plan-icon">✦</div>
                    <div>
                        <h2>Plan Details</h2>
                        <p>Start with the basic details of your activity.</p>
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="create-plan-form">
                    <div className="form-group">
                        <label className="form-label" htmlFor="title">
                            Plan Title <span className="required">*</span>
                        </label>

                        <input
                            id="title"
                            type="text"
                            name="title"
                            className="form-input"
                            placeholder="e.g. Weekend trip to Mussoorie"
                            value={formData.title}
                            onChange={handleChange}
                            maxLength={100}
                            required
                        />

                        <span className="field-hint">
                            Give your plan a short and meaningful name.
                        </span>
                    </div>

                    <div className="form-group">
                        <label className="form-label" htmlFor="description">
                            Description
                        </label>

                        <textarea
                            id="description"
                            name="description"
                            className="form-textarea"
                            placeholder="Tell your friends a little about the plan..."
                            value={formData.description}
                            onChange={handleChange}
                            rows={4}
                        />
                    </div>

                    <div className="form-group">
                        <label className="form-label" htmlFor="category">
                            Activity Category
                        </label>

                        <select
                            id="category"
                            name="category"
                            className="form-select"
                            value={formData.category}
                            onChange={handleChange}
                        >
                            <option value="trip">Trip</option>
                            <option value="outing">Outing</option>
                            <option value="movie">Movie</option>
                            <option value="dinner">Dinner</option>
                            <option value="sports">Sports</option>
                            <option value="celebration">Celebration</option>
                            <option value="other">Other</option>
                        </select>
                    </div>

                    <div className="form-group">
                        <label className="form-label" htmlFor="scheduled_at">
                            Date and Time
                        </label>

                        <input
                            id="scheduled_at"
                            type="datetime-local"
                            name="scheduled_at"
                            className="form-input"
                            value={formData.scheduled_at}
                            onChange={handleChange}
                        />

                        <span className="field-hint">
                            You can leave this empty and decide the date with
                            your friends later.
                        </span>
                    </div>

                    {error && (
                        <div className="form-error">
                            {error}
                        </div>
                    )}

                    <div className="create-plan-actions">
                        <Link to="/plans" className="btn btn-secondary">
                            Cancel
                        </Link>

                        <button
                            type="submit"
                            className="btn btn-primary"
                            disabled={loading}
                        >
                            {loading ? "Creating Plan..." : "Create Plan"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default CreatePlan;
