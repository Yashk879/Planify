
import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import "./Profile.css";

const Profile = () => {
    const { user, updateProfile, uploadAvatar } = useAuth();

    const [name, setName] = useState(user?.name || "");
    const [selectedImage, setSelectedImage] = useState(null);
    const [previewUrl, setPreviewUrl] = useState("");
    const [saving, setSaving] = useState(false);
    const [success, setSuccess] = useState("");
    const [error, setError] = useState("");

    useEffect(() => {
        setName(user?.name || "");
    }, [user?.name]);

    useEffect(() => {
        if (!selectedImage) {
            setPreviewUrl("");
            return;
        }

        const url = URL.createObjectURL(selectedImage);
        setPreviewUrl(url);

        return () => URL.revokeObjectURL(url);
    }, [selectedImage]);

    const getInitials = () => {
        if (!user?.name) return "U";

        return user.name
            .split(" ")
            .map((part) => part[0])
            .join("")
            .slice(0, 2)
            .toUpperCase();
    };

    const handleImageChange = (e) => {
        const file = e.target.files?.[0];

        if (!file) return;

        setError("");
        setSuccess("");

        if (!file.type.startsWith("image/")) {
            setError("Please select a valid image.");
            e.target.value = "";
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            setError("Image size must be less than 5 MB.");
            e.target.value = "";
            return;
        }

        setSelectedImage(file);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        setSuccess("");
        setError("");

        const trimmedName = name.trim();

        if (!trimmedName || trimmedName.length > 100) {
            setError("Name must be between 1 and 100 characters.");
            return;
        }

        const nameChanged = trimmedName !== user?.name;

        if (!nameChanged && !selectedImage) {
            setError("No changes to save.");
            return;
        }

        try {
            setSaving(true);

            const messages = [];

            if (nameChanged) {
                await updateProfile({ name: trimmedName });
                messages.push("Name updated successfully.");
            }

            if (selectedImage) {
                await uploadAvatar(selectedImage);
                messages.push("Profile picture updated successfully.");

                setSelectedImage(null);

                const fileInput = document.getElementById("profile-image");

                if (fileInput) {
                    fileInput.value = "";
                }
            }

            setSuccess(messages.join(" "));
        }
        catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to update profile."
            );
        }
        finally {
            setSaving(false);
        }
    };

    const handleCancel = () => {
        setName(user?.name || "");
        setSelectedImage(null);
        setSuccess("");
        setError("");

        const fileInput = document.getElementById("profile-image");

        if (fileInput) {
            fileInput.value = "";
        }
    };

    return (
        <div className="plans-page profile-page">

            <div className="profile-page-header">
                <div>
                    <span className="profile-eyebrow">
                        ACCOUNT SETTINGS
                    </span>

                    <h1>My Profile</h1>

                    <p>
                        Manage your personal information and profile details.
                    </p>
                </div>
            </div>

            <div className="profile-card">

                <div className="profile-top-section">

                    <div className="profile-picture-wrapper">

                        <div className="profile-picture">
                            {previewUrl || user?.avatar_url ? (
                                <img
                                    src={previewUrl || user.avatar_url}
                                    alt="Profile"
                                />
                            ) : (
                                <span>{getInitials()}</span>
                            )}
                        </div>

                        <label
                            htmlFor="profile-image"
                            className="profile-picture-edit"
                            title="Change profile picture"
                        >
                            <svg
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                <path d="M14 4h-4L8 7H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2-3Z" />
                                <circle cx="12" cy="13" r="3" />
                            </svg>
                        </label>

                        <input
                            id="profile-image"
                            type="file"
                            accept="image/*"
                            onChange={handleImageChange}
                            hidden
                        />
                    </div>

                    <div className="profile-user-info">
                        <span className="profile-user-label">
                            YOUR ACCOUNT
                        </span>

                        <h2>{user?.name || "User"}</h2>

                        <p>{user?.email}</p>

                        <span className="profile-avatar-hint">
                            JPG, PNG or WEBP · Max 5 MB
                        </span>
                    </div>

                </div>

                <div className="profile-divider" />

                <div className="profile-form-section">

                    <div className="profile-section-heading">
                        <div>
                            <h3>Personal Information</h3>
                            <p>
                                Update the details associated with your account.
                            </p>
                        </div>

                        <span className="profile-section-icon">
                            <svg
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                <circle cx="12" cy="8" r="4" />
                                <path d="M5 21v-2a7 7 0 0 1 14 0v2" />
                            </svg>
                        </span>
                    </div>

                    <form onSubmit={handleSubmit}>

                        <div className="profile-fields">

                            <div className="form-group">
                                <label htmlFor="profile-name">
                                    Full Name
                                </label>

                                <input
                                    id="profile-name"
                                    type="text"
                                    value={name}
                                    onChange={(e) => {
                                        setName(e.target.value);
                                        setSuccess("");
                                        setError("");
                                    }}
                                    maxLength={100}
                                    placeholder="Enter your full name"
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label htmlFor="profile-email">
                                    Email Address
                                </label>

                                <input
                                    id="profile-email"
                                    type="email"
                                    value={user?.email || ""}
                                    disabled
                                />

                                <small>
                                    Your email address cannot be changed.
                                </small>
                            </div>

                        </div>

                        {success && (
                            <div className="profile-message success">
                                <span>✓</span>
                                {success}
                            </div>
                        )}

                        {error && (
                            <div className="profile-message error">
                                <span>!</span>
                                {error}
                            </div>
                        )}

                        <div className="profile-form-footer">

                            <p>
                                Your profile information is visible to
                                members of your plans.
                            </p>

                            <div className="form-actions">
                                <button
                                    type="button"
                                    className="profile-cancel-btn"
                                    onClick={handleCancel}
                                    disabled={saving}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="profile-save-btn"
                                    disabled={saving}
                                >
                                    {saving ? "Saving..." : "Save Changes"}
                                </button>
                            </div>

                        </div>

                    </form>

                </div>

            </div>
        </div>
    );
};

export default Profile;
